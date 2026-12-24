import os
import sys
import json
import math
import time
import threading
import argparse
import subprocess
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import numpy as np
from PIL import Image, ImageDraw
import imageio_ffmpeg
from playwright.sync_api import sync_playwright

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "out")
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(os.path.join(OUT_DIR, "probes"), exist_ok=True)
os.makedirs(os.path.join(OUT_DIR, "milestones"), exist_ok=True)

class QuietHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)
    def log_message(self, format, *args):
        pass

def start_server():
    server = ThreadingHTTPServer(("127.0.0.1", 0), QuietHandler)
    port = server.server_address[1]
    th = threading.Thread(target=server.serve_forever, daemon=True)
    th.start()
    return server, port

def launch_browser(p):
    args = ["--enable-webgl", "--use-gl=angle"]
    for ch in ("chrome", "msedge", None):
        try:
            if ch:
                return p.chromium.launch(headless=True, channel=ch, args=args)
            return p.chromium.launch(headless=True, args=args)
        except Exception:
            continue
    return p.chromium.launch(headless=True, args=args)

def render_probe(t0, t1, name, cols=4, rows=4):
    server, port = start_server()
    n = cols * rows
    times = [t0 + (t1 - t0) * (i / max(1, n - 1)) for i in range(n)]
    tw, th = 480, 270
    sheet = Image.new("RGB", (cols * tw, rows * th), (10, 10, 12))
    draw = ImageDraw.Draw(sheet)

    with sync_playwright() as p:
        browser = launch_browser(p)
        page = browser.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
        page.on("pageerror", lambda e: print("PAGE ERROR:", e))
        page.goto(f"http://127.0.0.1:{port}/web/index.html", wait_until="domcontentloaded")
        page.wait_for_function("window.__READY__ === true", timeout=30000)

        for idx, ts in enumerate(times):
            page.evaluate(f"window.seek({ts:.5f}, 1)")
            png_bytes = page.screenshot(type="png")
            from io import BytesIO
            im = Image.open(BytesIO(png_bytes)).convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)
            r, c = divmod(idx, cols)
            x0, y0 = c * tw, r * th
            sheet.paste(im, (x0, y0))
            beat = (ts - 0.0992) / (60.0 / 139.0)
            draw.rectangle([x0 + 6, y0 + 6, x0 + 185, y0 + 28], fill=(0, 0, 0))
            draw.text((x0 + 12, y0 + 10), f"t={ts:6.2f}s | b={beat:5.1f}", fill=(255, 220, 80))
        browser.close()
    server.shutdown()
    out_p = os.path.join(OUT_DIR, "probes", f"probe_{name}.jpg")
    sheet.save(out_p, quality=88)
    print(f"PROBE SAVED: {out_p}")
    return out_p

def apply_music_automation(music, st0, SR):
    """Tasteful pro audio automation on the music stem (never overdone!):
    1. Rising swell + warm low-pass filter opening at the start (0.00s -> 1.85s)
    2. Subtle breath dip right before Act 2 beat entry (13.48s -> 13.88s)
    3. Cinematic underwater/muffle low-pass + dip during Act 3C Stillness (38.98s -> 41.36s)
       opening sharply into Drop 1 (41.538s)!
    """
    n = len(music)
    if n < 64:
        return music
    times = st0 + np.arange(n, dtype=np.float32) / float(SR)
    # Precompute warm 680Hz 4th-order Butterworth low-pass filtered stem (pure NumPy, zero scipy dependency!)
    freqs = np.fft.rfftfreq(n, d=1.0 / float(SR)).astype(np.float32)
    h_lp = 1.0 / np.sqrt(1.0 + (freqs / 680.0) ** 8)
    muffled = np.fft.irfft(np.fft.rfft(music, axis=0) * h_lp[:, None], n=n, axis=0).astype(np.float32)

    wet = np.zeros(n, dtype=np.float32)
    gain = np.ones(n, dtype=np.float32)

    # 1. Intro rising swell (0.00s -> 1.90s): gentle rise from quiet muffled depth into crisp full brightness
    m_intro = times < 1.90
    if np.any(m_intro):
        u = np.clip(times[m_intro] / 1.90, 0.0, 1.0)
        # Smooth S-curve volume rise from 0.24 (-12dB) -> 1.00 (0dB)
        s = u * u * (3.0 - 2.0 * u)
        gain[m_intro] *= (0.24 + 0.76 * s)
        # Low-pass opens smoothly across 0.0 -> 1.45s
        u_lp = np.clip(times[m_intro] / 1.45, 0.0, 1.0)
        wet[m_intro] = np.maximum(wet[m_intro], 0.80 * (1.0 - u_lp * u_lp * (3.0 - 2.0 * u_lp)))

    # 2. Micro-breath dip before Act 2 house beat (13.45s -> 13.91s)
    m_a2 = (times >= 13.45) & (times < 13.91)
    if np.any(m_a2):
        u = (times[m_a2] - 13.45) / 0.46
        env = np.sin(np.pi * np.clip(u, 0.0, 1.0))
        gain[m_a2] *= (1.0 - 0.22 * env)
        wet[m_a2] = np.maximum(wet[m_a2], 0.38 * env)

    # 3. Cinematic underwater muffle tension during Act 3C "ГЛАВНЫЕ ПОБЕДЫ" (38.98s -> 41.48s)
    m_3c = (times >= 38.98) & (times < 41.48)
    if np.any(m_3c):
        t_loc = times[m_3c] - 38.98
        dur_3c = 2.50
        # Fast dip into muffled space (0.20s), hold (1.90s), crisp filter sweep open (0.40s)
        env = np.ones_like(t_loc)
        in_m = t_loc < 0.20
        out_m = t_loc > (dur_3c - 0.40)
        env[in_m] = t_loc[in_m] / 0.20
        env[out_m] = np.clip((dur_3c - t_loc[out_m]) / 0.40, 0.0, 1.0)
        env = env * env * (3.0 - 2.0 * env)
        wet[m_3c] = np.maximum(wet[m_3c], 0.82 * env)
        gain[m_3c] *= (1.0 - 0.26 * env)

    out = music * (1.0 - wet[:, None]) + muffled * wet[:, None]
    out *= gain[:, None]
    return out

def build_audio_mix(t0, t1, sfx_events, out_wav, music_gain=0.92, sfx_gain=0.85, fade_out=0.0):
    """Mixes exact beat-locked slice [t0, t1] of track.wav + clean tactile studio foley SFX -> two-pass -14 LUFS."""
    SR = 48000
    dur = t1 - t0
    n_samples = int(round(dur * SR))
    track_p = os.path.join(ROOT, "assets", "audio", "track.wav")
    if not os.path.exists(track_p):
        track_p = os.path.join(ROOT, "assets", "audio", "track.mp3")

    # Decode exact track slice [t0, t1]
    raw = subprocess.run([
        FFMPEG, "-y", "-ss", f"{t0:.6f}", "-t", f"{dur:.6f}", "-i", track_p,
        "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"
    ], capture_output=True, check=True).stdout
    music = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy()
    if len(music) < n_samples:
        pad = np.zeros((n_samples - len(music), 2), dtype=np.float32)
        music = np.vstack([music, pad])
    else:
        music = music[:n_samples]

    music = apply_music_automation(music, t0, SR)
    mix = music * music_gain

    # Load clean SFX manifest
    sfx_json = os.path.join(ROOT, "assets", "sfx", "clean", "clean_sfx.json")
    sfx_cache = {}
    if os.path.exists(sfx_json):
        with open(sfx_json, "r", encoding="utf-8") as f:
            sfx_meta = json.load(f)
    else:
        sfx_meta = {}

    def get_sfx(name, pitch=1.0):
        key = (name, round(pitch, 3))
        if key in sfx_cache:
            return sfx_cache[key]
        info = sfx_meta.get(name)
        if not info:
            return None, 0.0
        sfx_path_resolved = info["file"]
        if not os.path.exists(sfx_path_resolved):
            sfx_path_resolved = os.path.join(ROOT, "assets", "sfx", "clean", os.path.basename(sfx_path_resolved))
        if not os.path.exists(sfx_path_resolved):
            return None, 0.0
        raw_s = subprocess.run([
            FFMPEG, "-y", "-i", sfx_path_resolved, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"
        ], capture_output=True, check=True).stdout
        arr = np.frombuffer(raw_s, dtype=np.float32).reshape(-1, 2)
        if abs(pitch - 1.0) > 0.005 and len(arr) > 10:
            new_len = max(10, int(len(arr) / pitch))
            xp = np.linspace(0, 1, len(arr))
            xq = np.linspace(0, 1, new_len)
            arr = np.column_stack([np.interp(xq, xp, arr[:, 0]), np.interp(xq, xp, arr[:, 1])]).astype(np.float32)
        off = info["anchor_offset"] / pitch
        sfx_cache[key] = (arr, off)
        return arr, off

    # Stamp every SFX event aligned to its exact transient anchor + stereo pan!
    placed = 0
    for ev in sfx_events:
        ev_t = ev["t"]
        if ev_t < t0 - 0.5 or ev_t > t1 + 0.5:
            continue
        arr, off = get_sfx(ev["sfx"], ev.get("pitch", 1.0))
        if arr is None:
            continue
        gain = ev.get("gain", 0.35) * sfx_gain
        pan = float(ev.get("pan", 0.0))  # -1 left .. +1 right
        l_g = gain * math.cos((pan + 1.0) * math.pi * 0.25) * math.sqrt(2.0)
        r_g = gain * math.sin((pan + 1.0) * math.pi * 0.25) * math.sqrt(2.0)

        start_s = (ev_t - t0) - off
        i0 = int(round(start_s * SR))
        s0 = 0
        if i0 < 0:
            s0 = -i0
            i0 = 0
        avail = min(len(arr) - s0, n_samples - i0)
        if avail > 0:
            mix[i0:i0+avail, 0] += arr[s0:s0+avail, 0] * l_g
            mix[i0:i0+avail, 1] += arr[s0:s0+avail, 1] * r_g
            placed += 1

    # Gentle soft limiter before two-pass loudnorm
    if fade_out > 0.01:
        fn = min(n_samples, int(fade_out * SR))
        mix[-fn:] *= np.linspace(1.0, 0.0, fn)[:, None]
    mix = np.tanh(mix * 0.92) / np.tanh(0.92)

    tmp_wav = out_wav.replace(".wav", "_raw.wav")
    p = subprocess.Popen([
        FFMPEG, "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-",
        "-c:a", "pcm_f32le", tmp_wav
    ], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    p.communicate(mix.astype(np.float32).tobytes())

    # Two-pass ffmpeg loudnorm strictly to -14 LUFS / TP -1.0 dB (ae-motion-edit-standards §5)
    p1 = subprocess.run([
        FFMPEG, "-y", "-i", tmp_wav,
        "-af", "loudnorm=I=-14:TP=-1.0:LRA=9:print_format=json",
        "-f", "null", "-"
    ], capture_output=True, text=True)
    stderr = p1.stderr
    js_start = stderr.rfind("{")
    js_end = stderr.rfind("}") + 1
    if js_start != -1 and js_end > js_start:
        st = json.loads(stderr[js_start:js_end])
        af2 = (
            f"loudnorm=I=-14:TP=-1.0:LRA=9:linear=true"
            f":measured_I={st['input_i']}:measured_TP={st['input_tp']}"
            f":measured_LRA={st['input_lra']}:measured_thresh={st['input_thresh']}"
            f":offset={st['target_offset']}"
        )
        subprocess.run([FFMPEG, "-y", "-i", tmp_wav, "-af", af2, "-ar", str(SR), "-c:a", "pcm_s16le", out_wav], capture_output=True, check=True)
        print(f"AUDIO MIXED ({placed} SFX) -> -14 LUFS / TP -1.0 dB: {out_wav}")
    else:
        subprocess.run([FFMPEG, "-y", "-i", tmp_wav, "-af", "loudnorm=I=-14:TP=-1.0:LRA=9", "-ar", str(SR), "-c:a", "pcm_s16le", out_wav], capture_output=True, check=True)
    if os.path.exists(tmp_wav):
        os.remove(tmp_wav)

def run_pops_qa(mp4_path):
    """Checks for one-frame white/black flashes & unexpected exposure pops (ae-motion-edit-standards §6)."""
    cmd = [
        FFMPEG, "-i", mp4_path,
        "-vf", "scale=160:90,format=gray",
        "-f", "rawvideo", "-"
    ]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    frame_sz = 160 * 90
    n = len(raw) // frame_sz
    frames = np.frombuffer(raw[:n * frame_sz], dtype=np.uint8).reshape(n, frame_sz)
    luma = frames.mean(axis=1)
    flashes = []
    white_frames = []
    for i in range(1, n - 1):
        # One-frame flash: huge spike up AND immediately back down on next frame
        d_prev = luma[i] - luma[i - 1]
        d_next = luma[i] - luma[i + 1]
        if (d_prev > 35 and d_next > 35) or (d_prev < -35 and d_next < -35):
            flashes.append((i, round(i / 60.0, 3), float(luma[i])))
        if luma[i] > 248.0:
            white_frames.append((i, round(i / 60.0, 3)))
    print(f"QA AUDIT [{os.path.basename(mp4_path)}]: frames={n} | one-frame flashes: {len(flashes)} | full-white frames: {len(white_frames)} | luma min={luma.min():.1f} max={luma.max():.1f}")
    if flashes:
        print("  FLASHES:", flashes[:5])
    return len(flashes), len(white_frames)

def build_segmented_audio_mix(segments, sfx_events, out_wav, music_gain=0.92, sfx_gain=0.85, fade_out=0.65, xfade=0.18):
    """Mixes multiple continuous timeline segments (e.g. Acts 1-3 + Loop Outro) into one seamless -14 LUFS WAV."""
    if len(segments) == 1:
        return build_audio_mix(segments[0][0], segments[0][1], sfx_events, out_wav, music_gain=music_gain, sfx_gain=sfx_gain, fade_out=fade_out)

    SR = 48000
    track_p = os.path.join(ROOT, "assets", "audio", "track.wav")
    if not os.path.exists(track_p):
        track_p = os.path.join(ROOT, "assets", "audio", "track.mp3")

    sfx_json = os.path.join(ROOT, "assets", "sfx", "clean", "clean_sfx.json")
    sfx_meta = {}
    if os.path.exists(sfx_json):
        with open(sfx_json, "r", encoding="utf-8") as f:
            sfx_meta = json.load(f)
    sfx_cache = {}

    def get_sfx(name, pitch=1.0):
        key = (name, round(pitch, 3))
        if key in sfx_cache:
            return sfx_cache[key]
        info = sfx_meta.get(name)
        if not info:
            return None, 0.0
        sp = info["file"]
        if not os.path.exists(sp):
            sp = os.path.join(ROOT, "assets", "sfx", "clean", os.path.basename(sp))
        if not os.path.exists(sp):
            return None, 0.0
        raw_s = subprocess.run([
            FFMPEG, "-y", "-i", sp, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"
        ], capture_output=True, check=True).stdout
        arr = np.frombuffer(raw_s, dtype=np.float32).reshape(-1, 2)
        if abs(pitch - 1.0) > 0.005 and len(arr) > 10:
            new_len = max(10, int(len(arr) / pitch))
            xp = np.linspace(0, 1, len(arr))
            xq = np.linspace(0, 1, new_len)
            arr = np.column_stack([np.interp(xq, xp, arr[:, 0]), np.interp(xq, xp, arr[:, 1])]).astype(np.float32)
        off = info["anchor_offset"] / pitch
        sfx_cache[key] = (arr, off)
        return arr, off

    parts = []
    placed = 0
    for seg_idx, (st0, st1) in enumerate(segments):
        dur = st1 - st0
        n_samples = int(round(dur * SR))
        raw = subprocess.run([
            FFMPEG, "-y", "-ss", f"{st0:.6f}", "-t", f"{dur:.6f}", "-i", track_p,
            "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"
        ], capture_output=True, check=True).stdout
        music = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy()
        if len(music) < n_samples:
            music = np.vstack([music, np.zeros((n_samples - len(music), 2), dtype=np.float32)])
        else:
            music = music[:n_samples]
        music = apply_music_automation(music, st0, SR)
        seg_mix = music * music_gain

        for ev in sfx_events:
            ev_t = ev["t"]
            if ev_t < st0 - 0.35 or ev_t > st1 + 0.35:
                continue
            arr, off = get_sfx(ev["sfx"], ev.get("pitch", 1.0))
            if arr is None:
                continue
            gain = ev.get("gain", 0.35) * sfx_gain
            pan = float(ev.get("pan", 0.0))
            l_g = gain * math.cos((pan + 1.0) * math.pi * 0.25) * math.sqrt(2.0)
            r_g = gain * math.sin((pan + 1.0) * math.pi * 0.25) * math.sqrt(2.0)
            i0 = int(round(((ev_t - st0) - off) * SR))
            s0 = 0
            if i0 < 0:
                s0 = -i0
                i0 = 0
            avail = min(len(arr) - s0, n_samples - i0)
            if avail > 0:
                seg_mix[i0:i0+avail, 0] += arr[s0:s0+avail, 0] * l_g
                seg_mix[i0:i0+avail, 1] += arr[s0:s0+avail, 1] * r_g
                placed += 1

        # Smooth micro-edge fade between concatenated segments to prevent any click
        xf = min(n_samples // 4, int(xfade * SR))
        if seg_idx > 0 and xf > 0:
            seg_mix[:xf] *= np.linspace(0.0, 1.0, xf)[:, None]
        if seg_idx < len(segments) - 1 and xf > 0:
            seg_mix[-xf:] *= np.linspace(1.0, 0.0, xf)[:, None]
        parts.append(seg_mix)

    mix = np.vstack(parts)
    # Gentle 40ms fade-in at 0.0s & smooth fade-out at loop tail for clickless loop!
    fin = min(len(mix), int(0.04 * SR))
    if fin > 0:
        mix[:fin] *= np.linspace(0.0, 1.0, fin)[:, None]
    if fade_out > 0.01:
        fn = min(len(mix), int(fade_out * SR))
        mix[-fn:] *= np.linspace(1.0, 0.0, fn)[:, None]
    mix = np.tanh(mix * 0.92) / np.tanh(0.92)

    tmp_wav = out_wav.replace(".wav", "_raw.wav")
    p = subprocess.Popen([
        FFMPEG, "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-",
        "-c:a", "pcm_f32le", tmp_wav
    ], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    p.communicate(mix.astype(np.float32).tobytes())

    p1 = subprocess.run([
        FFMPEG, "-y", "-i", tmp_wav,
        "-af", "loudnorm=I=-14:TP=-1.0:LRA=9:print_format=json",
        "-f", "null", "-"
    ], capture_output=True, text=True)
    stderr = p1.stderr
    js_start = stderr.rfind("{")
    js_end = stderr.rfind("}") + 1
    if js_start != -1 and js_end > js_start:
        st = json.loads(stderr[js_start:js_end])
        af2 = (
            f"loudnorm=I=-14:TP=-1.0:LRA=9:linear=true"
            f":measured_I={st['input_i']}:measured_TP={st['input_tp']}"
            f":measured_LRA={st['input_lra']}:measured_thresh={st['input_thresh']}"
            f":offset={st['target_offset']}"
        )
        subprocess.run([FFMPEG, "-y", "-i", tmp_wav, "-af", af2, "-ar", str(SR), "-c:a", "pcm_s16le", out_wav], capture_output=True, check=True)
        print(f"AUDIO MIXED ({placed} SFX across {len(segments)} segments) -> -14 LUFS / TP -1.0 dB: {out_wav}")
    else:
        subprocess.run([FFMPEG, "-y", "-i", tmp_wav, "-af", "loudnorm=I=-14:TP=-1.0:LRA=9", "-ar", str(SR), "-c:a", "pcm_s16le", out_wav], capture_output=True, check=True)
    if os.path.exists(tmp_wav):
        os.remove(tmp_wav)

def render_stage(t0, t1, name, fps=60, subframes=3, sfx_path=None, fade_out=0.0, append_outro=False):
    t_start_wall = time.time()
    segments = [(t0, t1)]
    if append_outro:
        # Seamlessly append Act 6B-2 loop outro (79.5236s .. 83.8268s) in one continuous H.264 pass!
        segments.append((79.5236, 83.8268))

    frame_times = []
    for st0, st1 in segments:
        n_f = int(round((st1 - st0) * fps))
        for fi in range(n_f):
            frame_times.append(st0 + fi / float(fps))
    total_frames = len(frame_times)
    server, port = start_server()

    # Load SFX events if provided
    sfx_events = []
    if sfx_path and os.path.exists(sfx_path):
        with open(sfx_path, "r", encoding="utf-8") as f:
            sfx_events = json.load(f)

    wav_path = os.path.join(OUT_DIR, f"{name}_audio.wav")
    build_segmented_audio_mix(segments, sfx_events, wav_path, fade_out=fade_out)

    out_mp4 = os.path.join(OUT_DIR, f"{name}.mp4")
    # Pipe raw JPEG/PNG frames directly into ffmpeg H.264 BT.709 TV-range (-crf 14 -preset slow -g 30 -bf 0)
    ff_cmd = [
        FFMPEG, "-y",
        "-f", "image2pipe", "-vcodec", "mjpeg", "-framerate", str(fps), "-i", "-",
        "-i", wav_path,
        "-map", "0:v:0", "-map", "1:a:0",
        "-vf", "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p",
        "-c:v", "libx264", "-crf", "14", "-preset", "slow", "-g", "30", "-bf", "0",
        "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
        "-c:a", "aac", "-b:a", "256k",
        "-movflags", "+faststart",
        "-shortest",
        out_mp4
    ]
    ff = subprocess.Popen(ff_cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)

    with sync_playwright() as p:
        browser = launch_browser(p)
        page = browser.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
        page.on("pageerror", lambda e: print("PAGE ERROR:", e))
        page.goto(f"http://127.0.0.1:{port}/web/index.html", wait_until="domcontentloaded")
        page.wait_for_function("window.__READY__ === true", timeout=30000)

        cdp = page.context.new_cdp_session(page)
        import base64
        for f_idx, ts in enumerate(frame_times):
            page.evaluate(f"window.seek({ts:.6f}, {subframes})")
            res = cdp.send("Page.captureScreenshot", {"format": "jpeg", "quality": 98})
            ff.stdin.write(base64.b64decode(res["data"]))
            if (f_idx + 1) % 120 == 0 or f_idx == total_frames - 1:
                elapsed = time.time() - t_start_wall
                rate = (f_idx + 1) / max(0.01, elapsed)
                print(f"  [{name}] frame {f_idx+1}/{total_frames} ({100*(f_idx+1)/total_frames:.0f}%) | {rate:.1f} fps | elapsed {elapsed:.1f}s", flush=True)
        browser.close()

    ff.stdin.close()
    _, err = ff.communicate()
    server.shutdown()
    if ff.returncode != 0:
        print("FFMPEG ERROR:", err.decode("utf-8", errors="ignore")[-800:])
        sys.exit(1)
    print(f"RENDER COMPLETE: {out_mp4} ({time.time() - t_start_wall:.1f}s)")
    run_pops_qa(out_mp4)
    return out_mp4

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--mode", choices=["probe", "render", "qa"], required=True)
    ap.add_argument("--t0", type=float, default=0.0)
    ap.add_argument("--t1", type=float, default=13.9121)
    ap.add_argument("--name", type=str, default="stage1")
    ap.add_argument("--fps", type=int, default=60)
    ap.add_argument("--subframes", type=int, default=3)
    ap.add_argument("--sfx", type=str, default=os.path.join(ROOT, "sfx_timeline.json"))
    ap.add_argument("--fade-out", type=float, default=0.0)
    ap.add_argument("--append-outro", action="store_true", help="Seamlessly append Act 6B-2 loop outro (79.5236..83.8268s)")
    args = ap.parse_args()

    if args.mode == "probe":
        render_probe(args.t0, args.t1, args.name)
    elif args.mode == "render":
        render_stage(args.t0, args.t1, args.name, fps=args.fps, subframes=args.subframes, sfx_path=args.sfx, fade_out=args.fade_out, append_outro=args.append_outro)
    elif args.mode == "qa":
        run_pops_qa(os.path.join(OUT_DIR, f"{args.name}.mp4"))
