import os
import sys
import json
import math
import time
import threading
import argparse
import subprocess
from http.server import HTTPServer, SimpleHTTPRequestHandler
import numpy as np
from PIL import Image, ImageDraw
import imageio_ffmpeg
from playwright.sync_api import sync_playwright

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
ROOT = r"c:\Users\PC\Desktop\моушн для итоги года в шки\shki_2026_motion"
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
    server = HTTPServer(("127.0.0.1", 0), QuietHandler)
    port = server.server_address[1]
    th = threading.Thread(target=server.serve_forever, daemon=True)
    th.start()
    return server, port

def render_probe(t0, t1, name, cols=4, rows=4):
    server, port = start_server()
    n = cols * rows
    times = [t0 + (t1 - t0) * (i / max(1, n - 1)) for i in range(n)]
    tw, th = 480, 270
    sheet = Image.new("RGB", (cols * tw, rows * th), (10, 10, 12))
    draw = ImageDraw.Draw(sheet)

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=["--enable-webgl", "--use-gl=angle"])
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

def build_audio_mix(t0, t1, sfx_events, out_wav, music_gain=0.92, sfx_gain=0.85, fade_out=0.0):
    """Mixes exact beat-locked slice [t0, t1] of track.wav + clean tactile studio foley SFX -> two-pass -14 LUFS."""
    SR = 48000
    dur = t1 - t0
    n_samples = int(round(dur * SR))
    track_p = os.path.join(ROOT, "assets", "audio", "track.wav")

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
        if not info or not os.path.exists(info["file"]):
            return None, 0.0
        raw_s = subprocess.run([
            FFMPEG, "-y", "-i", info["file"], "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"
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

def render_stage(t0, t1, name, fps=60, subframes=3, sfx_path=None, fade_out=0.0):
    t_start_wall = time.time()
    dur = t1 - t0
    total_frames = int(round(dur * fps))
    server, port = start_server()

    # Load SFX events if provided
    sfx_events = []
    if sfx_path and os.path.exists(sfx_path):
        with open(sfx_path, "r", encoding="utf-8") as f:
            sfx_events = json.load(f)

    wav_path = os.path.join(OUT_DIR, f"{name}_audio.wav")
    build_audio_mix(t0, t1, sfx_events, wav_path, fade_out=fade_out)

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
        browser = p.chromium.launch(headless=True, args=["--enable-webgl", "--use-gl=angle"])
        page = browser.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
        page.on("pageerror", lambda e: print("PAGE ERROR:", e))
        page.goto(f"http://127.0.0.1:{port}/web/index.html", wait_until="domcontentloaded")
        page.wait_for_function("window.__READY__ === true", timeout=30000)

        cdp = page.context.new_cdp_session(page)
        import base64
        for f_idx in range(total_frames):
            ts = t0 + f_idx / float(fps)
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
    args = ap.parse_args()

    if args.mode == "probe":
        render_probe(args.t0, args.t1, args.name)
    elif args.mode == "render":
        render_stage(args.t0, args.t1, args.name, fps=args.fps, subframes=args.subframes, sfx_path=args.sfx, fade_out=args.fade_out)
    elif args.mode == "qa":
        run_pops_qa(os.path.join(OUT_DIR, f"{args.name}.mp4"))
