"""Build inert HTML data blocks for the standalone local hand tracker."""
from pathlib import Path
import base64, gzip, hashlib, re

ROOT = Path(__file__).resolve().parent
PACKAGE = ROOT / 'node_modules/@mediapipe/tasks-vision'
MODEL = ROOT / 'hand_landmarker.task'
MODEL_SHA256 = 'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1'
assert hashlib.sha256(MODEL.read_bytes()).hexdigest() == MODEL_SHA256
assert '"version": "1.5.0"' in (PACKAGE / "package.json").read_text()
MODULE = (PACKAGE / "vision_bundle.mjs").read_text()
# Pin and fail closed. Only remove reporting from this exact upstream bundle.
a = MODULE.index('kh=class{constructor(t){this.j=[],this.o=new ph,')
b = MODULE.index(';class Sh{',a)
assert MODULE[a:b].count('https://odml.pa.googleapis.com/v1/log') == 1
MODULE = '/* MODIFIED for 星铃圣诞树: disabled metrics transport, removed source-map directive, scoped export to HandLandmarker. */\n' + MODULE[:a] + 'kh=class{constructor(){this.error=true}close(){}flush(){}}' + MODULE[b:]
MODULE = MODULE.split('//# sourceMappingURL=')[0]
assert 'odml.pa.googleapis.com' not in MODULE
LOADER = (PACKAGE/'wasm/vision_wasm_internal.js').read_text()
assert LOADER.count('var err = console.error.bind(console);') == 1
LOADER = '/* MODIFIED: label TFLite INFO messages as informational in the browser console. */\n' + LOADER.replace(
  'var err = console.error.bind(console);',
  'var err = (...args) => /^INFO:/.test(args[0]) ? console.info(...args) : console.error(...args);'
)
def record(name, data):
    payload = base64.b64encode(gzip.compress(data, compresslevel=9, mtime=0)).decode()
    return '<script type="application/octet-stream" id="hm-' + name + '">' + payload + '</script>\n'
def inert(name, raw):
    assert not re.search(r'</?script|<!--',raw,re.I)
    return '<script type="text/plain" id="hm-' + name + '">\n' + raw + '\n</script>\n'
notice = """MediaPipe, Copyright The MediaPipe Authors / Google LLC.
Hand Landmarker (FP16, version 1) and MediaPipe Tasks Vision 1.5.0.
Sources:
https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task
https://www.npmjs.com/package/@mediapipe/tasks-vision/v/1.5.0
https://github.com/google-ai-edge/mediapipe
Modified vision_bundle.mjs: offline build disables metrics transport and removes the source-map directive, limits the export to HandLandmarker.
Modified vision_wasm_internal.js: route INFO messages to console.info.
Original package notices and Apache 2.0 license follow. The stock notice mentions metrics which are disabled here.
""" + (PACKAGE/'LICENSE').read_text() + '\n' + (PACKAGE/'NOTICE').read_text()
# Resolve the public HandLandmarker export within the self-contained worker bundle.
symbol = re.search(r'([A-Za-z_$][\w$]*) as HandLandmarker\b', MODULE)[1]
MODULE = MODULE[:MODULE.rindex('export{')] + f'const LocalHandLandmarker = {symbol};\n'
entry = (ROOT/'tracker.worker.js').read_text()
out = (inert("license", notice) +
       inert("worker", entry) +
       record("module", MODULE.encode()) +
       record("loader", LOADER.encode()) +
       record("wasm", (PACKAGE/'wasm/vision_wasm_internal.wasm').read_bytes()) +
       record("model", MODEL.read_bytes()))
(ROOT/'embed.html').write_text(out)
print('Wrote', len(out.encode()), 'bytes to camera/embed.html')
