import os
import json
import urllib.request
import urllib.parse
import subprocess
import numpy as np
import imageio_ffmpeg

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
SFX_DIR = r"c:\Users\PC\Desktop\моушн для итоги года в шки\shki_2026_motion\assets\sfx"
RAW_DIR = os.path.join(SFX_DIR, "_raw")
os.makedirs(RAW_DIR, exist_ok=True)

QUERIES = {
    "shutter":      ("camera shutter click", 0.05, 1.5),
    "mech_click":   ("mechanical switch click", 0.02, 1.0),
    "mouse_click":  ("mouse click", 0.02, 1.0),
    "whoosh_soft":  ("whoosh air pass", 0.2, 2.5),
    "sub_impact":   ("cinematic boom impact", 0.3, 4.0),
    "film_click":   ("film projector reel click", 0.1, 3.0),
    "tactile_thud": ("wooden knock tap", 0.05, 1.5),
    "glass_drop":   ("water drop single", 0.05, 1.5),
    "tape_snap":    ("cassette button click", 0.05, 1.5),
}

headers = {"User-Agent": "SHKI2026MotionEditor/1.0"}
manifest = {}

for name, (q, min_d, max_d) in QUERIES.items():
    params = urllib.parse.urlencode({
        "q": q,
        "page_size": 15,
        "license": "cc0,pdm,by",
    })
    url = f"https://api.openverse.org/v1/audio/?{params}"
    try:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        results = data.get("results", [])
        picked = None
        for r in results:
            dur_ms = r.get("duration") or 0
            dur_s = dur_ms / 1000.0
            aurl = r.get("url")
            if aurl and min_d <= dur_s <= max_d * 2.5:
                picked = r
                break
        if not picked and results:
            picked = results[0]
        if not picked:
            print(f"NO RESULT for {name} ({q})")
            continue
        aurl = picked["url"]
        ext = os.path.splitext(urllib.parse.urlparse(aurl).path)[1] or ".mp3"
        raw_p = os.path.join(RAW_DIR, f"{name}{ext}")
        req2 = urllib.request.Request(aurl, headers=headers)
        with urllib.request.urlopen(req2, timeout=20) as r2, open(raw_p, "wb") as out_f:
            out_f.write(r2.read())
        # Convert to 48kHz stereo WAV, strip leading silence, trim cleanly to max_d
        wav_p = os.path.join(SFX_DIR, f"{name}.wav")
        cmd = [
            FFMPEG, "-y", "-i", raw_p,
            "-af", f"silenceremove=start_periods=1:start_duration=0.005:start_threshold=-45dB,atrim=0:{max_d},afade=t=out:st={max(0.05, max_d-0.06)}:d=0.06",
            "-ac", "2", "-ar", "48000", wav_p
        ]
        subprocess.run(cmd, capture_output=True, check=True)
        # Verify non-empty
        raw_pcm = subprocess.run([FFMPEG, "-y", "-i", wav_p, "-ac", "1", "-ar", "48000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
        arr = np.frombuffer(raw_pcm, dtype=np.float32)
        pk = float(np.max(np.abs(arr))) if len(arr) else 0.0
        manifest[name] = {
            "file": wav_p,
            "title": picked.get("title"),
            "creator": picked.get("creator"),
            "license": picked.get("license"),
            "duration": round(len(arr) / 48000.0, 3),
            "peak": round(pk, 4),
        }
        print(f"OK {name:14s} | {len(arr)/48000.0:.2f}s | pk={pk:.3f} | {picked.get('title','')[:40]} ({picked.get('license')})")
    except Exception as e:
        print(f"ERR {name}: {e}")

with open(os.path.join(SFX_DIR, "sfx_manifest.json"), "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2, ensure_ascii=False)
print("Saved sfx_manifest.json with", len(manifest), "sounds")
