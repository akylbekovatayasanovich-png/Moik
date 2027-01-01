"""Free voices for reel.json, made on your own computer with Kokoro (Apache 2.0). No account, no limit.

    pip install kokoro-onnx soundfile
    python voice.py                 writes audio/line-1.wav, line-2.wav ...
    python voice.py 3 5             only these lines again

Each character's voice is set in reel.json:  "cast": { "milo": { "voice": "am_puck", "speed": 1.0 } }
Good ones: am_puck am_fenrir am_michael (American men), af_heart af_bella af_nicole (American women),
bm_george bm_fable (British men), bf_emma (British woman).
Your own recordings work too: save them as audio/line-1.wav (or .mp3, .m4a) and skip this script.
"""
import json, os, sys, urllib.request
import soundfile as sf
from kokoro_onnx import Kokoro

URL = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
here = os.path.dirname(os.path.abspath(__file__)); os.chdir(here)
home = os.environ.get("KOKORO", "models"); os.makedirs(home, exist_ok=True); os.makedirs("audio", exist_ok=True)
paths = []
for name in ("kokoro-v1.0.onnx", "voices-v1.0.bin"):
    p = os.path.join(home, name); paths.append(p)
    if not os.path.exists(p):
        print("getting", name, "(once, about 340 MB for both files)"); urllib.request.urlretrieve(URL + name, p + ".part"); os.replace(p + ".part", p)
reel = json.load(open("reel.json", encoding="utf8")); k = Kokoro(*paths); only = {int(a) for a in sys.argv[1:]}
spare = ["am_puck", "af_heart", "am_fenrir", "af_bella"]; order = list(reel["cast"])
for i, line in enumerate(reel["lines"], 1):
    if only and i not in only: continue
    c = reel["cast"][line["who"]]; voice = c.get("voice") or spare[order.index(line["who"]) % 4]
    x, sr = k.create(line.get("speak", line["say"]), voice=voice, speed=line.get("speed", c.get("speed", 1.0)), lang="en-gb" if voice[0] == "b" else "en-us")
    sf.write(f"audio/line-{i}.wav", x, sr); print(f"line {i}: {len(x) / sr:.2f}s  {voice}  {line['say']}")
