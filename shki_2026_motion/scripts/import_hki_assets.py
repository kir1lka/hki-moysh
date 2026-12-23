import os
import json
import base64
import shutil
import subprocess
import numpy as np
from io import BytesIO
from PIL import Image, ImageOps, ImageEnhance
import imageio_ffmpeg

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
ROOT = r"c:\Users\PC\Desktop\моушн для итоги года в шки\shki_2026_motion"
HKI_REF = r"C:\Users\PC\Desktop\моушн\hki_motion"
BRAIN_OUT = r"C:\Users\PC\.gemini\antigravity\brain\054ee862-856f-41a0-a28f-3841d9cc1825\browser_sandbox\outputs"

PHOTO_DIR = os.path.join(ROOT, "assets", "photos")
DITHER_DIR = os.path.join(ROOT, "assets", "photos_dither")
FONT_DIR = os.path.join(ROOT, "assets", "fonts")
CLEAN_SFX = os.path.join(ROOT, "assets", "sfx", "clean")
os.makedirs(FONT_DIR, exist_ok=True)
os.makedirs(CLEAN_SFX, exist_ok=True)

# 1. Copy Golos Text + JetBrains Mono fonts from hki_motion
ref_fonts = os.path.join(HKI_REF, "assets", "fonts")
if os.path.isdir(ref_fonts):
    for fn in os.listdir(ref_fonts):
        shutil.copy2(os.path.join(ref_fonts, fn), os.path.join(FONT_DIR, fn))
    print("Copied Golos Text + JetBrains Mono fonts!")

# 2. Decode ALL 21 official hki-stroitel.ru/studios photos + teacher portraits!
BAYER_4 = np.array([
    [ 0,  8,  2, 10],
    [12,  4, 14,  6],
    [ 3, 11,  1,  9],
    [15,  7, 13,  5]
], dtype=np.float32) / 16.0

def make_bayer_dither(im: Image.Image, cell=4) -> Image.Image:
    w, h = im.size
    sw, sh = max(1, w // cell), max(1, h // cell)
    small = im.resize((sw, sh), Image.Resampling.BILINEAR)
    arr = np.asarray(small, dtype=np.float32) / 255.0
    lum = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]
    thresh = np.tile(BAYER_4, ((sh + 3) // 4, (sw + 3) // 4))[:sh, :sw]
    on = (lum * 1.05 > thresh * 0.92).astype(np.float32)[:, :, None]
    lit = np.clip(arr * 0.88 + 0.04, 0.0, 1.0)
    dark = arr * 0.08 + np.array([0.02, 0.02, 0.025], dtype=np.float32)
    out = on * lit + (1.0 - on) * dark
    return Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).resize((w, h), Image.Resampling.NEAREST)

def crop_cover(im: Image.Image, tw: int, th: int, y_bias=0.32) -> Image.Image:
    w, h = im.size
    scale = max(tw / w, th / h)
    nw, nh = int(round(w * scale)), int(round(h * scale))
    im = im.resize((nw, nh), Image.Resampling.LANCZOS)
    x0 = (nw - tw) // 2
    y0 = int((nh - th) * y_bias)
    return im.crop((x0, y0, x0 + tw, y0 + th))

manifest_path = os.path.join(ROOT, "assets", "manifest.json")
with open(manifest_path, "r", encoding="utf-8") as f:
    manifest = json.load(f)

CODE_MAP = {
    "АН": "anim",
    "ДЗ": "design",
    "ЗВ": "sound",
    "ВР": "vr",
    "ФВ": "photo",
    "ЭЛ": "music",
}

def save_asset_from_b64(key, b64_uri, is_portrait=False):
    if not b64_uri or "," not in b64_uri:
        return
    raw_bytes = base64.b64decode(b64_uri.split(",", 1)[1])
    with Image.open(BytesIO(raw_bytes)) as raw:
        im = ImageOps.exif_transpose(raw).convert("RGB")
        im = ImageEnhance.Contrast(im).enhance(1.05)
        im = ImageEnhance.Color(im).enhance(1.04)
        yb = 0.22 if is_portrait else 0.36
        crop_cover(im, 1280, 854, yb).save(os.path.join(PHOTO_DIR, f"{key}.jpg"), quality=92)
        card = crop_cover(im, 640, 800, yb)
        card.save(os.path.join(PHOTO_DIR, f"{key}_card.jpg"), quality=92)
        make_bayer_dither(card, cell=4).save(os.path.join(DITHER_DIR, f"{key}_card_dither.png"))
        manifest[key] = {
            "land": f"assets/photos/{key}.jpg",
            "card": f"assets/photos/{key}_card.jpg",
            "dither": f"assets/photos_dither/{key}_card_dither.png",
        }
        print(f"DECODED OFFICIAL {key} ({im.size})")

studios_meta = []
for jf in ["step_24.json", "step_26.json", "step_28.json"]:
    jp = os.path.join(BRAIN_OUT, jf)
    if not os.path.exists(jp):
        continue
    with open(jp, "r", encoding="utf-8") as f:
        data = json.load(f)
    chunks = data.get("value", {}).get("chunk", [])
    for st in chunks:
        code = st.get("code", "")
        slug = CODE_MAP.get(code, f"st_{st.get('id', 0)}")
        tphoto = st.get("teacherPhoto")
        if tphoto:
            save_asset_from_b64(f"site_teacher_{slug}", tphoto, is_portrait=True)
        for idx, p_uri in enumerate(st.get("photos", [])):
            save_asset_from_b64(f"site_studio_{slug}_{idx}", p_uri, is_portrait=False)
        studios_meta.append({
            "slug": slug,
            "code": code,
            "name": st.get("name") or st.get("title"),
            "teacher": st.get("teacherName") or st.get("teacher"),
            "photo_count": len(st.get("photos", [])),
        })

with open(manifest_path, "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2, ensure_ascii=False)
print(f"Manifest now has {len(manifest)} total curated assets!")

# 3. Import & polish pro studio SFX from hki_motion/assets/sfx
SR = 48000
sfx_json_p = os.path.join(CLEAN_SFX, "clean_sfx.json")
with open(sfx_json_p, "r", encoding="utf-8") as f:
    sfx_meta = json.load(f)

PRO_SFX = {
    "pro_shutter_crisp":  ("camera_01_camera_shutter_click.mp3",           0.008, 0.22, 180, 15000, 0.88),
    "pro_shutter_hard":   ("camera_02_camera_shutter_hard_click.mp3",      0.008, 0.24, 150, 15000, 0.88),
    "pro_shutter_vint":   ("camera_03_vintage_camera_shutter.mp3",         0.008, 0.28, 160, 14000, 0.86),
    "pro_click_select":   ("click_03_select_click.mp3",                    0.005, 0.14, 250, 15000, 0.86),
    "pro_click_double":   ("click_02_fast_double_click_on_mouse.mp3",      0.006, 0.26, 300, 15000, 0.85),
    "pro_tech_select":    ("technology_04_modern_technology_select.mp3",   0.006, 0.22, 220, 14000, 0.84),
    "pro_wood_hit":       ("impact_04_wood_hard_hit.mp3",                  0.006, 0.25,  70, 12000, 0.90),
    "pro_impact_deep":    ("impact_01_cinematic_whoosh_deep_impact.mp3",   0.380, 1.45,  28,  9000, 0.92),
    "pro_impact_big":     ("impact_02_big_cinematic_impact.mp3",           0.015, 1.50,  28,  9000, 0.92),
    "pro_whoosh_fast":    ("transition_01_cinematic_whoosh_fast_transition.mp3", 0.220, 0.34, 110, 9000, 0.85),
    "pro_sweep_small":    ("transition_02_fast_small_sweep_transition.mp3",      0.160, 0.26, 150, 10000, 0.84),
    "pro_whoosh_air":     ("whoosh_01_air_woosh.mp3",                            0.200, 0.32, 120,  8000, 0.84),
    "pro_whoosh_arrow":   ("whoosh_03_arrow_whoosh.mp3",                         0.150, 0.24, 180, 10000, 0.84),
    "pro_glitch_elec":    ("glitch_01_small_electric_glitch.mp3",                0.008, 0.24, 200, 14000, 0.85),
    "pro_glitch_static":  ("glitch_03_glitch_static.mp3",                        0.008, 0.26, 220, 14000, 0.84),
}

ref_sfx_dir = os.path.join(HKI_REF, "assets", "sfx")
for name, (fn, pre_s, post_s, hp, lp, norm_pk) in PRO_SFX.items():
    src = os.path.join(ref_sfx_dir, fn)
    if not os.path.exists(src):
        continue
    raw = subprocess.run([FFMPEG, "-y", "-i", src, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    arr = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2)
    mono = np.mean(np.abs(arr), axis=1)
    k = max(1, int(SR * 0.004))
    env = np.convolve(mono, np.ones(k) / k, mode="same")
    pk_i = int(np.argmax(env))
    if "whoosh" in name or "sweep" in name or "impact_deep" in name:
        anchor = pk_i
    else:
        s_search = max(0, pk_i - int(SR * 0.06))
        above = np.where(env[s_search:pk_i+1] > env[pk_i] * 0.22)[0]
        anchor = s_search + int(above[0]) if len(above) else pk_i

    i0 = max(0, anchor - int(pre_s * SR))
    i1 = min(len(arr), anchor + int(post_s * SR))
    seg = arr[i0:i1].copy()
    if len(seg) < int(0.02 * SR):
        continue
    fi = min(len(seg) // 4, int(0.004 * SR))
    fo = min(len(seg) // 2, int(min(0.14, post_s * 0.35) * SR))
    if fi > 1:
        seg[:fi] *= np.linspace(0, 1, fi)[:, None]
    if fo > 1:
        seg[-fo:] *= np.linspace(1, 0, fo)[:, None]
    mx = float(np.max(np.abs(seg)))
    if mx > 1e-6:
        seg = seg * (norm_pk / mx)
    out_wav = os.path.join(CLEAN_SFX, f"{name}.wav")
    p = subprocess.Popen([
        FFMPEG, "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-",
        "-af", f"highpass=f={hp},lowpass=f={lp}",
        "-c:a", "pcm_s16le", out_wav
    ], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    p.communicate(seg.astype(np.float32).tobytes())
    sfx_meta[name] = {
        "file": out_wav,
        "duration": round(len(seg) / float(SR), 4),
        "anchor_offset": round((anchor - i0) / float(SR), 4),
    }
    print(f"PRO SFX {name:18s} | dur={len(seg)/SR:.3f}s | anchor={(anchor-i0)/SR:.3f}s")

with open(sfx_json_p, "w", encoding="utf-8") as f:
    json.dump(sfx_meta, f, indent=2)
print("Total polished studio SFX available:", len(sfx_meta))
