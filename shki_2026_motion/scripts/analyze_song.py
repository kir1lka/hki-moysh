import subprocess
import json
import os
import numpy as np
import imageio_ffmpeg

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
SRC = r"C:\Users\PC\.gemini\antigravity\brain\96487cd0-fad3-4498-b5c5-c5f2b329ae49\.user_uploaded\uploaded_media_1798029722773.mp3"
OUT_DIR = r"c:\Users\PC\Desktop\моушн для итоги года в шки\shki_2026_motion\assets\audio"
os.makedirs(OUT_DIR, exist_ok=True)
WAV_PATH = os.path.join(OUT_DIR, "track.wav")
MP3_PATH = os.path.join(OUT_DIR, "track.mp3")

import shutil
if not os.path.exists(MP3_PATH):
    shutil.copy2(SRC, MP3_PATH)

# Decode to 44100 Hz mono float32 raw PCM via ffmpeg
cmd = [
    FFMPEG, "-y", "-i", MP3_PATH,
    "-ac", "1", "-ar", "44100", "-f", "f32le", "-"
]
proc = subprocess.run(cmd, capture_output=True, check=True)
samples = np.frombuffer(proc.stdout, dtype=np.float32)
sr = 44100
dur = len(samples) / sr
print(f"Duration: {dur:.3f}s ({len(samples)} samples @ {sr}Hz)")

# Also save stereo 48kHz WAV for precision mixing later
subprocess.run([FFMPEG, "-y", "-i", MP3_PATH, "-ac", "2", "-ar", "48000", WAV_PATH], capture_output=True, check=True)

# 1. Compute 50ms RMS energy profile (and sub-bass 20-150Hz energy for kick/drop detection)
win = int(sr * 0.05)  # 50ms
n_win = len(samples) // win
trimmed = samples[:n_win * win].reshape(n_win, win)
rms_50ms = np.sqrt(np.mean(trimmed ** 2, axis=1))

# Also compute 10ms high-res onset envelope + low-pass (kick) envelope
hop = int(sr * 0.01)  # 10ms
n_frames = (len(samples) - 2048) // hop
low_e = np.zeros(n_frames)
mid_e = np.zeros(n_frames)
hi_e = np.zeros(n_frames)
full_e = np.zeros(n_frames)
freqs = np.fft.rfftfreq(2048, 1.0 / sr)
low_mask = (freqs >= 30) & (freqs <= 130)
mid_mask = (freqs > 130) & (freqs <= 2000)
hi_mask = (freqs > 2000) & (freqs <= 12000)
hann = np.hanning(2048)

for i in range(n_frames):
    seg = samples[i * hop : i * hop + 2048] * hann
    spec = np.abs(np.fft.rfft(seg)) ** 2
    low_e[i] = np.sqrt(np.mean(spec[low_mask]))
    mid_e[i] = np.sqrt(np.mean(spec[mid_mask]))
    hi_e[i] = np.sqrt(np.mean(spec[hi_mask]))
    full_e[i] = np.sqrt(np.mean(spec))

# Find kick onsets during the heavy drop section (41s to 68s) to get ULTRA-EXACT BPM
s0, s1 = int(41.0 / 0.01), int(68.0 / 0.01)
drop_low = low_e[s0:s1]
onset = np.maximum(0, np.diff(drop_low, prepend=drop_low[0]))
# Autocorrelation on onset curve (lag 0.35s to 0.60s -> 100 to 171 BPM)
ac = np.correlate(onset - onset.mean(), onset - onset.mean(), mode='full')
ac = ac[len(onset)-1:]
min_lag = int(0.35 / 0.01)
max_lag = int(0.60 / 0.01)
best_lag = min_lag + np.argmax(ac[min_lag:max_lag])
approx_period = best_lag * 0.01
print(f"Approx beat period from autocorr: {approx_period:.4f}s (~{60.0/approx_period:.2f} BPM)")

# Refine BPM & phase by finding individual kick peaks in [41s, 68s] and linear regression
thresh = np.percentile(onset, 85)
peaks = []
i = 2
while i < len(onset) - 2:
    if onset[i] > thresh and onset[i] == np.max(onset[i-5:i+6]):
        peaks.append((s0 + i) * 0.01)
        i += int(approx_period * 0.65 / 0.01)
    else:
        i += 1

# Match peaks to integer beat indices
if len(peaks) >= 8:
    t_ref = peaks[0]
    beat_idx = np.round((np.array(peaks) - t_ref) / approx_period)
    # Keep peaks within 0.03s of grid
    coeffs = np.polyfit(beat_idx, peaks, 1)
    period = coeffs[0]
    t0_fit = coeffs[1]
    resid = np.abs(np.array(peaks) - (t0_fit + beat_idx * period))
    inliers = resid < 0.025
    coeffs = np.polyfit(beat_idx[inliers], np.array(peaks)[inliers], 1)
    period = coeffs[0]
    t0_fit = coeffs[1]
    bpm = 60.0 / period
    # Project t0_fit back near 0
    phase = t0_fit % period
    print(f"EXACT BPM: {bpm:.4f} | Beat period: {period:.5f}s | Bar (4 beats): {4*period:.4f}s | Phase offset: {phase:.4f}s | Inliers: {inliers.sum()}/{len(peaks)}")
else:
    bpm = 60.0 / approx_period
    period = approx_period
    phase = 0.0

# Print 1-second energy map across the entire track to locate EVERY section boundary
print("\n=== TRACK ENERGY PROFILE (every 1.0s) ===")
for sec in range(int(dur)):
    i0 = sec * 20
    i1 = min(len(rms_50ms), (sec + 1) * 20)
    r = rms_50ms[i0:i1].mean()
    j0 = sec * 100
    j1 = min(len(low_e), (sec + 1) * 100)
    lo = low_e[j0:j1].mean()
    bar_str = "#" * int(min(40, r * 80))
    lo_str = "*" * int(min(20, lo / (np.max(low_e) + 1e-6) * 25))
    print(f"{sec:3d}s | RMS {r:.3f} {bar_str:<40} | BASS {lo_str}")

# Find exact section transitions using 50ms sub-bass jumps
print("\n=== HIGH-RES TRANSITIONS (12-16s, 26-44s, 67-71s, 80-84s) ===")
for start_s, end_s in [(12.5, 15.0), (26.5, 29.0), (39.5, 43.0), (67.5, 70.5), (81.0, 84.0)]:
    print(f"--- Window {start_s}s to {end_s}s ---")
    for idx in range(int(start_s/0.05), min(len(rms_50ms), int(end_s/0.05))):
        t = idx * 0.05
        lo_val = low_e[int(t/0.01):int((t+0.05)/0.01)].mean()
        print(f"  {t:6.2f}s | RMS {rms_50ms[idx]:.3f} | LOW {lo_val:8.1f}")

# Save full beat grid JSON
beats = []
b = 0
t = phase
while t < dur:
    beats.append(round(float(t), 4))
    b += 1
    t = phase + b * period

analysis = {
    "duration": round(float(dur), 4),
    "bpm": round(float(bpm), 4),
    "beat_period": round(float(period), 5),
    "bar_period": round(float(4 * period), 5),
    "phase": round(float(phase), 4),
    "beats": beats
}
with open(os.path.join(OUT_DIR, "beat_analysis.json"), "w", encoding="utf-8") as f:
    json.dump(analysis, f, indent=2)
print("\nSaved beat_analysis.json")
