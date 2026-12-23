import os
import json
import subprocess
import numpy as np
import imageio_ffmpeg

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TRACK = os.path.join(ROOT, "assets", "audio", "track.mp3")
OUT_JSON = os.path.join(ROOT, "assets", "audio", "spectrum.json")

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
SR = 22050
FPS = 30
BANDS = 24
DURATION = 84.5

def main():
    cmd = [
        FFMPEG, "-y", "-i", TRACK,
        "-t", str(DURATION),
        "-ac", "1", "-ar", str(SR),
        "-f", "f32le", "-"
    ]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    y = np.frombuffer(raw, dtype=np.float32)

    hop = SR // FPS
    n_fft = 2048
    win = np.hanning(n_fft).astype(np.float32)
    freqs = np.fft.rfftfreq(n_fft, d=1.0 / SR)

    # Logarithmic frequency bands from 35 Hz to 10500 Hz
    edges = np.geomspace(35.0, 10500.0, BANDS + 1)
    band_masks = []
    for i in range(BANDS):
        m = (freqs >= edges[i]) & (freqs < edges[i + 1])
        if not np.any(m):
            idx = int(np.argmin(np.abs(freqs - 0.5 * (edges[i] + edges[i + 1]))))
            m[idx] = True
        band_masks.append(m)

    n_frames = int(len(y) // hop)
    spec = np.zeros((n_frames, BANDS), dtype=np.float32)
    rms = np.zeros(n_frames, dtype=np.float32)

    for fi in range(n_frames):
        center = fi * hop
        s0 = center - n_fft // 2
        s1 = s0 + n_fft
        buf = np.zeros(n_fft, dtype=np.float32)
        src0 = max(0, s0)
        src1 = min(len(y), s1)
        dst0 = src0 - s0
        dst1 = dst0 + (src1 - src0)
        if src1 > src0:
            buf[dst0:dst1] = y[src0:src1]
        rms[fi] = float(np.sqrt(np.mean(buf * buf) + 1e-12))
        mag = np.abs(np.fft.rfft(buf * win))
        for b in range(BANDS):
            spec[fi, b] = float(np.mean(mag[band_masks[b]]))

    # Log compression + per-band adaptive normalization so even quiet acapella has lively motion
    spec = np.log1p(spec * 2.4)
    p95 = np.percentile(spec, 98, axis=0) + 1e-5
    spec = np.clip(spec / p95, 0.0, 1.0)

    # Smooth slightly over time (fast attack, smooth release) for silky 60fps equalizer feel
    sm = np.zeros_like(spec)
    sm[0] = spec[0]
    for fi in range(1, n_frames):
        up = spec[fi] > sm[fi - 1]
        sm[fi] = np.where(up, sm[fi - 1] * 0.35 + spec[fi] * 0.65, sm[fi - 1] * 0.72 + spec[fi] * 0.28)

    rms_norm = np.clip(rms / (np.percentile(rms, 98) + 1e-6), 0.0, 1.0)
    rms_sm = np.zeros_like(rms_norm)
    rms_sm[0] = rms_norm[0]
    for fi in range(1, n_frames):
        if rms_norm[fi] > rms_sm[fi - 1]:
            rms_sm[fi] = rms_sm[fi - 1] * 0.3 + rms_norm[fi] * 0.7
        else:
            rms_sm[fi] = rms_sm[fi - 1] * 0.74 + rms_norm[fi] * 0.26

    # Quantize to 0..100 integers for super compact JSON
    frames_q = np.round(sm * 100).astype(int).tolist()
    rms_q = np.round(rms_sm * 100).astype(int).tolist()
    bass_q = np.round(np.mean(sm[:, 0:5], axis=1) * 100).astype(int).tolist()
    mid_q = np.round(np.mean(sm[:, 5:14], axis=1) * 100).astype(int).tolist()
    high_q = np.round(np.mean(sm[:, 14:24], axis=1) * 100).astype(int).tolist()

    data = {
        "fps": FPS,
        "bands": BANDS,
        "frames": frames_q,
        "rms": rms_q,
        "bass": bass_q,
        "mid": mid_q,
        "high": high_q,
    }
    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(data, f, separators=(",", ":"))
    print(f"Saved {OUT_JSON}: {n_frames} frames x {BANDS} bands ({os.path.getsize(OUT_JSON)//1024} KB)")

if __name__ == "__main__":
    main()
