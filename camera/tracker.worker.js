// This entry is concatenated to the pinned ESM task bundle and its WASM loader.
// No importScripts or network access. Only one frame in flight at a time.
let localHandDetector;
self.onmessage = async ({ data }) => {
  const { bitmap, time } = data;
  try {
    if (data.init) {
      const { wasm, options } = data.init;
      const program = await WebAssembly.compile(wasm);
      self.ModuleFactory = ModuleFactory;
      self.Module = {
        instantiateWasm(imports, ready) {
          ready(new WebAssembly.Instance(program, imports), program);
          return {};
        }
      };
      const files = { wasmLoaderPath: '', wasmBinaryPath: '' };
      localHandDetector = await LocalHandLandmarker.createFromOptions(files, options);
      postMessage({ ready: true });
    } else {
      const result = localHandDetector.detectForVideo(bitmap, time);
      postMessage({ hands: result.landmarks, time });
    }
  } catch (err) {
    postMessage({ error: String(err?.message || err) });
  } finally {
    bitmap?.close();
  }
};
