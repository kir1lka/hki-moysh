import subprocess
import json
import os
import numpy as np
import imageio_ffmpeg

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
WAV_PATH = r"c:\Users\PC\Desktop\моушн для итоги года в шки\shki_2026_motion\assets\audio\track.wav"
OUT_JSON = r"c:\Users\PC\Desktop\моушн для итоги года в шки\shki_2026_motion\assets\audio\beat_grid.json"

cmd = [FFMPEG, "-y", "-i", WAV_PATH, "-ac", "1", "-ar", "44100", "-f", "f32le", "-"]
proc = subprocess.run(cmd, capture_output=True, check=True)
samples = np.frombuffer(proc.stdout, dtype=np.float32)
sr = 44100
dur = len(samples) / sr

# Compute 5ms high-res kick (40-120Hz) onset envelope
hop = int(sr * 0.005)  # 5ms
n_frames = (len(samples) - 2048) // hop
freqs = np.fft.rfftfreq(2048, 1.0 / sr)
low_mask = (freqs >= 35) & (freqs <= 125)
hann = np.hanning(2048)

low_e = np.zeros(n_frames)
for i in range(n_frames):
    seg = samples[i * hop : i * hop + 2048] * hann
    spec = np.abs(np.fft.rfft(seg)) ** 2
    low_e[i] = np.sqrt(np.mean(spec[low_mask]))

onset = np.maximum(0, np.diff(low_e, prepend=low_e[0]))

# Grid search exact BPM in [138.0, 141.0] and phase in [0, period)
# over the drop region 41.0s to 83.0s
s0 = int(41.0 / 0.005)
s1 = int(82.8 / 0.005)
t_axis = np.arange(n_frames) * 0.005

best_score = -1.0
best_bpm = 140.0
best_phase = 0.0

for bpm in np.linspace(139.0, 140.5, 301):
    period = 60.0 / bpm
    # test phases in 5ms steps
    phases = np.arange(0, period, 0.005)
    for ph in phases:
        k0 = int(np.ceil((41.0 - ph) / period))
        k1 = int(np.floor((82.8 - ph) / period))
        idxs = np.round((ph + np.arange(k0, k1 + 1) * period) / 0.005).astype(int)
        idxs = idxs[(idxs >= 2) & (idxs < n_frames - 2)]
        # sum peak in ±10ms around each grid line
        score = sum(np.max(onset[idx-2:idx+3]) for idx in idxs)
        if score > best_score:
            best_score = score
            best_bpm = bpm
            best_phase = ph

# Fine refine around best_bpm
for bpm in np.linspace(best_bpm - 0.05, best_bpm + 0.05, 201):
    period = 60.0 / bpm
    for ph in np.linspace(max(0, best_phase - 0.015), best_phase + 0.015, 61):
        k0 = int(np.ceil((41.0 - ph) / period))
        k1 = int(np.floor((82.8 - ph) / period))
        idxs = np.round((ph + np.arange(k0, k1 + 1) * period) / 0.005).astype(int)
        idxs = idxs[(idxs >= 2) & (idxs < n_frames - 2)]
        score = sum(np.max(onset[idx-1:idx+2]) for idx in idxs)
        if score > best_score:
            best_score = score
            best_bpm = bpm
            best_phase = ph

period = 60.0 / best_bpm
bar = 4 * period
print(f"LOCKED BPM: {best_bpm:.4f} | Beat: {period:.5f}s | Bar (4 beats): {bar:.5f}s | Phase: {best_phase:.4f}s")

# Inspect every bar (4 beats) from 0 to 153s with RMS & BASS energy
print("\n=== BAR-BY-BAR MUSICAL MAP ===")
bars = []
b_idx = 0
t = best_phase
# find bar 0 near t=0 (check energy at every beat near 0, 13.7, 27.4, 41.1)
# First find the exact DROP 1 beat (highest kick onset jump between 40.5 and 42.0)
drop_beats = []
k = 0
while best_phase + k * period < dur:
    bt = best_phase + k * period
    if 40.5 <= bt <= 42.0:
        idx = int(bt / 0.005)
        e_after = low_e[idx:idx+40].mean()
        e_before = low_e[idx-40:idx].mean()
        drop_beats.append((bt, k, e_before, e_after, onset[idx-2:idx+3].max()))
    k += 1

print("Candidate DROP 1 beats (40.5-42.0s):")
for bt, k, eb, ea, pk in drop_beats:
    print(f"  beat #{k:3d} @ {bt:7.4f}s | low_before={eb:6.1f} -> low_after={ea:6.1f} | onset_pk={pk:6.1f}")

# Find drop_k as the beat where low_after jumps massively
drop_k = max(drop_beats, key=lambda x: x[3] - x[2])[1]
bar_origin_k = drop_k % 4
print(f"\nDROP 1 locked at beat #{drop_k} ({best_phase + drop_k * period:.4f}s), bar_origin_k={bar_origin_k}")

for bar_num in range(0, int((dur - best_phase) / bar) + 1):
    k_start = bar_origin_k + bar_num * 4
    bt = best_phase + k_start * period
    if bt >= dur - 0.5:
        break
    i0 = int(bt * sr)
    i1 = min(len(samples), int((bt + bar) * sr))
    rms = float(np.sqrt(np.mean(samples[i0:i1] ** 2)))
    f0 = int(bt / 0.005)
    f1 = min(n_frames, int((bt + bar) * 200))
    lo = float(low_e[f0:f1].mean())
    tag = ""
    if k_start == drop_k:
        tag = "  <=== DROP 1"
    elif abs(bt - 13.7) < 1.0:
        tag = "  <=== VERSE/BEAT 1"
    elif abs(bt - 27.4) < 1.0:
        tag = "  <=== BUILDUP 1"
    elif abs(bt - 68.6) < 1.0:
        tag = "  <=== CHOPPY GROOVE BREAK"
    elif abs(bt - 82.3) < 1.0:
        tag = "  <=== SECTION 2"
    bars.append({"bar": bar_num, "beat_idx": int(k_start), "t": round(float(bt), 4), "rms": round(rms, 4), "bass": round(lo, 1)})
    print(f"Bar {bar_num:2d} (beat {k_start:3d}) @ {bt:7.3f}s | RMS {rms:.3f} | BASS {lo:6.1f}{tag}")

grid = {
    "duration": round(float(dur), 4),
    "bpm": round(float(best_bpm), 4),
    "beat_period": round(float(period), 5),
    "bar_period": round(float(bar), 5),
    "phase": round(float(best_phase), 4),
    "drop1_beat": int(drop_k),
    "drop1_t": round(float(best_phase + drop_k * period), 4),
    "bar_origin_k": int(bar_origin_k),
    "bars": bars,
}
with open(OUT_JSON, "w", encoding="utf-8") as f:
    json.dump(grid, f, indent=2, ensure_ascii=False)
print(f"\nSaved {OUT_JSON}")
