// Local-only MediaPipe hand tracking. Assets are inert until the user grants access.
const packed = name => document.getElementById('hm-' + name).textContent.trim();

async function unpack(name) {
  const value = packed(name);
  let bytes;
  if (Uint8Array.fromBase64) bytes = Uint8Array.fromBase64(value);
  else {
    const str = atob(value);
    bytes = new Uint8Array(str.length);
    for (let i = 0; i < bytes.length; i++) bytes[i] = str.charCodeAt(i);
  }
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function disposeURLs(list) {
  for (const url of list.splice(0)) URL.revokeObjectURL(url);
}

async function loadEngine(session) {
  const [module, loader, wasm, model] = await Promise.all(['module','loader','wasm','model'].map(unpack));
  if (session.done) return;
  const blobURL = (bytes, type='text/javascript') => {
    const url = URL.createObjectURL(new Blob(Array.isArray(bytes) ? bytes : [bytes], {type}));
    session.urls.push(url);
    return url;
  };
  try {
    const options = {
      baseOptions: {modelAssetBuffer: model, delegate: 'CPU'},
      runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: 0.48,
      minHandPresenceConfidence: 0.45, minTrackingConfidence: 0.5
    };
    if (session.offload) {
      // WebKit denies a nested blob import inside file:// workers. Load the
      // complete module as one blob, then transfer model + WASM bytes directly.
      const code = [module, '\n', loader, '\n', packed('worker')];
      const worker = session.worker = new Worker(blobURL(code));
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => finish(new Error('Worker load timeout')), 11000);
        const finish = err => {
          clearTimeout(timer);
          worker.onmessage = worker.onerror = session.abortInit = null;
          if (err) reject(err);
          else resolve();
        };
        session.abortInit = () => finish();
        worker.onmessage = e => finish(e.data.ready ? null : new Error(e.data.error));
        worker.onerror = e => { e.preventDefault(); finish(new Error(e.message)); };
        worker.postMessage({init:{wasm, options}}, [wasm.buffer, model.buffer]);
      });
    } else {
      const {HandLandmarker} = await import(blobURL([module, '\nexport {LocalHandLandmarker as HandLandmarker};']));
      const files = { wasmLoaderPath: blobURL(loader), wasmBinaryPath: blobURL(wasm, 'application/wasm') };
      if (session.done) return;
      const engine = await HandLandmarker.createFromOptions(files, options);
      if (session.done) engine.close();
      else session.engine = engine;
    }
  } finally {
    disposeURLs(session.urls);
  }
}

function reason(error) {
  if (error?.hint) return error.hint;
  switch (error?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return '请在浏览器与系统隐私设置中允许摄像头，再点一次开启。';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return '未找到摄像头，请接入设备后再试。';
    case 'NotReadableError':
    case 'AbortError':
      return '摄像头暂不可用，请关闭其他占用摄像头的应用后再试。';
    default:
      return '手势识别启动失败，请用新版 Chrome 打开完整的 HTML 文件重试。';
  }
}

function release(workerSession) {
  workerSession.abortInit?.();
  workerSession.worker?.terminate();
  workerSession.worker = null;
  try { workerSession.engine?.close(); } catch {}
  workerSession.engine = null;
  disposeURLs(workerSession.urls);
  clearTimeout(workerSession.alarm);
  cancelAnimationFrame(workerSession.tick);
}

function closeStream(stream) {
  for (const track of stream?.getTracks() || []) track.stop();
}

export function createCamera({video, onHands, onState}) {
  let current = null;
  video.muted = true;
  video.playsInline = true;
  video.setAttribute('playsinline', '');

  function shutdown(s, error) {
    if (!s || s.done) return;
    s.done = true;
    current = null;
    window.removeEventListener('pagehide', stop);
    document.removeEventListener('visibilitychange', visibility);
    closeStream(s.stream);
    video.pause();
    video.srcObject = null;
    release(s);
    if (s.live) onHands([], performance.now());
    onState(error ? 'error' : 'stopped', error ? reason(error) : '摄像头已关闭');
  }
  function stop() { shutdown(current); }
  function visibility() {
    const s = current;
    if (!s) return;
    if (document.hidden) {
      s.ignoreBefore = performance.now();
      if (s.live) onHands([], s.ignoreBefore);
    } else if (s.stream && video.paused) {
      video.play().catch(err => shutdown(s, err));
    }
  }

  async function detect(s) {
    if (s.done) return false;
    try {
      await loadEngine(s);
    } catch (error) {
      if (s.done) return false;
      if (s.offload) {
        console.warn('Hand tracker worker unavailable, using main thread.', error);
        release(s);
        s.offload = false;
        return detect(s);
      }
      throw error;
    }
    if (s.done) return false;
    const worker = s.worker;
    let busy = false, lastTime = -1, previousFrame = -1, inactive = false;
    const recover = error => {
      if (s.done || inactive) return;
      inactive = true;
      release(s);
      if (!s.offload) { shutdown(s, error); return; }
      s.offload = false;
      onState('loading', '正在切换手势识别模式…');
      detect(s).catch(e => shutdown(s, e));
    };
    function result(hands, time) {
      if (s.done || inactive) return;
      clearTimeout(s.alarm);
      busy = false;
      if (!document.hidden && time >= s.ignoreBefore) onHands(hands, time);
    }
    if (worker) {
      worker.onmessage = event => {
        const {hands, time, error} = event.data;
        if (error) recover(new Error(error));
        else result(hands, time);
      };
      worker.onerror = event => { event.preventDefault(); recover(new Error(event.message)); };
      worker.onmessageerror = recover;
    }
    function tick() {
      if (s.done || inactive) return;
      s.tick = requestAnimationFrame(tick);
      if (busy || document.hidden || s.muted || video.readyState < 2 || !video.videoWidth || video.paused) return;
      const time = performance.now();
      if (time - lastTime < (worker ? 29 : 42) || video.currentTime === previousFrame) return;
      previousFrame = video.currentTime;
      lastTime = time;
      busy = true;
      // Drop intermediate frames while processing, keeping the pointer close to the hand.
      if (worker) {
        s.alarm = setTimeout(() => recover(new Error('Worker frame timeout')), 5000);
        createImageBitmap(video).then(bitmap => {
          if (s.done || inactive) { bitmap.close(); return; }
          try { worker.postMessage({bitmap, time}, [bitmap]); }
          catch (err) { bitmap.close(); recover(err); }
        }, recover);
      } else {
        let hands;
        try { hands = s.engine.detectForVideo(video, time).landmarks; }
        catch (error) { recover(error); return; }
        result(hands, time);
      }
    }
    s.live = true;
    onState('live', '请把手放在镜头前');
    tick();
    return true;
  }

  async function start() {
    if (current) return !!current.live;
    const s = current = {
      done:false, live:false, muted:false, ignoreBefore:0, stream:null, urls:[], worker:null, engine:null,
      offload: !!(window.Worker && window.OffscreenCanvas && window.createImageBitmap)
    };
    window.addEventListener('pagehide', stop);
    document.addEventListener('visibilitychange', visibility);
    onState('starting', '请允许使用摄像头');
    if (s.done) return false;
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) {
        throw {hint:'请在 Chrome 中直接打开本地 HTML，或使用 HTTPS / localhost。'};
      }
      if (!window.WebAssembly || !window.DecompressionStream) {
        throw {hint:'当前浏览器不支持离线识别，请用新版 Chrome 打开。'};
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio:false,
        video:{facingMode:{ideal:'user'}, width:{ideal:640}, height:{ideal:480}, frameRate:{ideal:30}}
      });
      // A permission prompt can outlast a stop/restart. Never adopt a stale stream.
      if (s.done) { closeStream(stream); return false; }
      s.stream = stream;
      for (const track of stream.getVideoTracks()) {
        track.addEventListener('mute', () => {
          if (s.done) return;
          s.muted = true;
          s.ignoreBefore = performance.now();
          if (s.live) onHands([], s.ignoreBefore);
        });
        track.addEventListener('unmute', () => { s.muted = false; });
        track.addEventListener('ended', () => shutdown(s, {hint:'摄像头连接已断开，请重新开启。'}), {once:true});
      }
      onState('loading', '正在载入本地手势识别…');
      if (s.done) return false;
      video.srcObject = stream;
      s.alarm = setTimeout(() => {
        shutdown(s, {hint:'未收到摄像头画面，请检查设备连接后重新开启。'});
      }, 12000);
      await video.play();
      clearTimeout(s.alarm);
      return await detect(s);
    } catch (error) {
      shutdown(s, error);
      return false;
    }
  }
  return {start, stop, get active() {return !!current;}, get live(){return !!current?.live;}};
}
