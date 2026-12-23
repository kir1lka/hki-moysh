import os
import json
import subprocess
import numpy as np
import imageio_ffmpeg

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
SFX_DIR = r"c:\Users\PC\Desktop\моушн для итоги года в шки\shki_2026_motion\assets\sfx"
CLEAN_DIR = os.path.join(SFX_DIR, "clean")
os.makedirs(CLEAN_DIR, exist_ok=True)
SR = 48000

# Target clean window around strongest peak: (pre_s, post_s, hp_hz, lp_hz, norm_peak)
SPECS = {
    "shutter":      (0.008, 0.18,  200, 14000, 0.85),
    "mech_click":   (0.008, 0.14,  250, 14000, 0.85),
    "mouse_click":  (0.005, 0.08,  400, 15000, 0.82),
    "tape_snap":    (0.008, 0.15,  180, 12000, 0.85),
    "tactile_thud": (0.005, 0.08,   80,  8000, 0.85),
    "glass_drop":   (0.006, 0.22,  250, 11000, 0.78),
    "whoosh_soft":  (0.240, 0.32,  120,  6500, 0.80),
    "sub_impact":   (0.015, 1.35,   28,  4500, 0.90),
}

meta = {}
for name, (pre_s, post_s, hp, lp, norm_pk) in SPECS.items():
    src = os.path.join(SFX_DIR, f"{name}.wav")
    if not os.path.exists(src):
        continue
    raw = subprocess.run([FFMPEG, "-y", "-i", src, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    arr = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2)
    mono = np.mean(np.abs(arr), axis=1)
    # Smooth envelope 3ms to find main transient
    k = max(1, int(SR * 0.003))
    env = np.convolve(mono, np.ones(k) / k, mode="same")
    pk_i = int(np.argmax(env))
    # For clicks/shutters, find first strong onset (25% of max) within 40ms before pk_i
    if name not in ("whoosh_soft",):
        s_search = max(0, pk_i - int(SR * 0.05))
        above = np.where(env[s_search:pk_i+1] > env[pk_i] * 0.25)[0]
        anchor = s_search + int(above[0]) if len(above) else pk_i
    else:
        anchor = pk_i

    i0 = max(0, anchor - int(pre_s * SR))
    i1 = min(len(arr), anchor + int(post_s * SR))
    seg = arr[i0:i1].copy()
    if len(seg) < int(0.02 * SR):
        continue

    # Smooth fade-in (3ms) and fade-out (25ms or 30% of tail)
    fi = min(len(seg) // 4, int(0.003 * SR))
    fo = min(len(seg) // 2, int(min(0.12, post_s * 0.35) * SR))
    if fi > 1:
        seg[:fi] *= np.linspace(0, 1, fi)[:, None]
    if fo > 1:
        seg[-fo:] *= np.linspace(1, 0, fo)[:, None]

    # Peak normalize
    mx = float(np.max(np.abs(seg)))
    if mx > 1e-6:
        seg = seg * (norm_pk / mx)

    out_wav = os.path.join(CLEAN_DIR, f"{name}.wav")
    # Pipe through ffmpeg bandpass EQ so every foley is studio-dry and clean
    p = subprocess.Popen([
        FFMPEG, "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-",
        "-af", f"highpass=f={hp},lowpass=f={lp}",
        "-c:a", "pcm_s16le", out_wav
    ], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    p.communicate(seg.astype(np.float32).tobytes())

    anchor_offset = (anchor - i0) / float(SR)
    meta[name] = {
        "file": out_wav,
        "duration": round(len(seg) / float(SR), 4),
        "anchor_offset": round(anchor_offset, 4),
    }
    print(f"POLISHED {name:14s} | dur={len(seg)/SR:.3f}s | anchor={anchor_offset:.3f}s")

with open(os.path.join(CLEAN_DIR, "clean_sfx.json"), "w", encoding="utf-8") as f:
    json.dump(meta, f, indent=2)
print("Saved clean_sfx.json")
