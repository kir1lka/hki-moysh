import os
import json
import subprocess
import numpy as np
from PIL import Image, ImageOps, ImageEnhance
import imageio_ffmpeg

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
ROOT = r"c:\Users\PC\Desktop\моушн для итоги года в шки\shki_2026_motion"
PHOTO_DIR = os.path.join(ROOT, "assets", "photos")
DITHER_DIR = os.path.join(ROOT, "assets", "photos_dither")
LOGO_DIR = os.path.join(ROOT, "assets", "brand")
os.makedirs(PHOTO_DIR, exist_ok=True)
os.makedirs(DITHER_DIR, exist_ok=True)
os.makedirs(LOGO_DIR, exist_ok=True)

SOURCES = {
    # Core SHKI spaces
    "shki_hall_vr":      r"Z:\ФОТО ВИДЕО АРХИВ\ШКИ Фото\шки фото\Новая папка\4N9A0548.JPG",
    "shki_hall_art":     r"Z:\ФОТО ВИДЕО АРХИВ\ШКИ Фото\шки фото\Новая папка\4N9A0553.JPG",
    "shki_glass":        r"Z:\ФОТО ВИДЕО АРХИВ\ШКИ Фото\шки фото\Новая папка\4N9A0536.JPG",
    # 6 Studios hero shots
    "studio_photo":      r"Z:\ФОТО ВИДЕО АРХИВ\8 марта с мамами\4N9A2865.JPG",
    "studio_photo2":     r"Z:\ФОТО ВИДЕО АРХИВ\Фотоквест 01.07.2026\4N9A6335.JPG",
    "studio_anim":       r"Z:\ФОТО ВИДЕО АРХИВ\Анимашки 03.04\2L2A3186.JPG",
    "studio_anim2":      r"Z:\ФОТО ВИДЕО АРХИВ\анимация 10.06.2026\2L2A8215.JPG",
    "studio_design":     r"Z:\ФОТО ВИДЕО АРХИВ\Деревяшки 02.04\2L4A3585.JPG",
    "studio_design2":    r"Z:\ФОТО ВИДЕО АРХИВ\Конец года защита проектов\2L2A6183.JPG",
    "studio_vr":         r"Z:\ФОТО ВИДЕО АРХИВ\Конец года защита проектов\2L2A6207.JPG",
    "studio_vr2":        r"Z:\ФОТО ВИДЕО АРХИВ\День округа 12.09.2026\Фото\2L2A3844.JPG",
    "studio_sound":      r"Z:\ФОТО ВИДЕО АРХИВ\мАСТЕР КЛАСС 28.10.2026\4N9A9391.JPG",
    "studio_music":      r"Z:\ФОТО ВИДЕО АРХИВ\МК 29.10.2026\2L4A9400.JPG",
    # Major 2026 achievements, projects & events
    "awards_diploma1":   r"Z:\ФОТО ВИДЕО АРХИВ\Дипломы Дети\2L2A3978.JPG",
    "awards_diploma2":   r"Z:\ФОТО ВИДЕО АРХИВ\Дипломы Дети\2L2A4243.JPG",
    "awards_diploma3":   r"Z:\ФОТО ВИДЕО АРХИВ\Дипломы Дети\2L2A4747.JPG",
    "project_voronets":  r"Z:\ФОТО ВИДЕО АРХИВ\Воронец 20.04.2026\ФОТО\2L2A3826.JPG",
    "project_voronets2": r"Z:\ФОТО ВИДЕО АРХИВ\Воронец 20.04.2026\ФОТО\2L2A3901.JPG",
    "project_defense":   r"Z:\ФОТО ВИДЕО АРХИВ\Конец года защита проектов\2L2A6195.JPG",
    "event_open_doors":  r"Z:\ФОТО ВИДЕО АРХИВ\День Открытых дверей ШКИ (18.04.2026)\ФОТО\2L2A3595.JPG",
    "event_open_vr":     r"Z:\ФОТО ВИДЕО АРХИВ\День Открытых дверей ШКИ (18.04.2026)\ФОТО\2L2A3675.JPG",
    "event_vgik":        r"Z:\ФОТО ВИДЕО АРХИВ\27.02.2026 мастер класс и беседа\2L2A2032.JPG",
    "event_vgik_talk":   r"Z:\ФОТО ВИДЕО АРХИВ\27.02.2026 мастер класс и беседа\2L2A1890.JPG",
    "event_chabrets":    r"Z:\ФОТО ВИДЕО АРХИВ\Фестиваль Чабреца 04.07.2026\В ВК альбом\2L2A1716.JPG",
    "event_chabrets2":   r"Z:\ФОТО ВИДЕО АРХИВ\Фестиваль Чабреца 04.07.2026\с Яндекс диска\2L2A1220.JPG",
    "event_alekseevka":  r"Z:\ФОТО ВИДЕО АРХИВ\Алексеевская Шки и Шки Строитель 20.11.2026\2L1A9962.JPG",
    "event_shag":        r"Z:\ФОТО ВИДЕО АРХИВ\Шаг за шагом 30.11.2026\2L1A0033.JPG",
    "event_craft":       r"Z:\ФОТО ВИДЕО АРХИВ\Мастер класс 19.11.2026\2L1A0001.JPG",
    "event_ded_moroz":   r"Z:\ФОТО ВИДЕО АРХИВ\День рождения Деда Мороза\Фото\2L1A0158.JPG",
    "event_marketing":   r"Z:\ФОТО ВИДЕО АРХИВ\Обучение маркетинг будущего 10.11.2026\2L1A9401.JPG",
    "teacher_1":         r"Z:\ФОТО ВИДЕО АРХИВ\Фото преподавателей\норм jpg\2L2A1110.JPG",
    "teacher_2":         r"Z:\ФОТО ВИДЕО АРХИВ\Фото преподавателей\норм jpg\4N9A0682.jpg",
    "teacher_3":         r"Z:\ФОТО ВИДЕО АРХИВ\Фото преподавателей\норм jpg\4N9A0687.jpg",
}

# 4x4 Ordered Bayer Matrix normalized to [0, 1)
BAYER_4 = np.array([
    [ 0,  8,  2, 10],
    [12,  4, 14,  6],
    [ 3, 11,  1,  9],
    [15,  7, 13,  5]
], dtype=np.float32) / 16.0

def make_bayer_dither(im: Image.Image, cell=4) -> Image.Image:
    """Reelfolio Loupe style 4px ordered Bayer color-tinted halftone dither on deep dark ground."""
    w, h = im.size
    sw, sh = max(1, w // cell), max(1, h // cell)
    small = im.resize((sw, sh), Image.Resampling.BILINEAR)
    arr = np.asarray(small, dtype=np.float32) / 255.0
    # Slight moody contrast boost for crisp halftone dots
    lum = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]
    # Tile Bayer 4x4 across (sh, sw)
    ty = (sh + 3) // 4
    tx = (sw + 3) // 4
    thresh = np.tile(BAYER_4, (ty, tx))[:sh, :sw]
    # Dot mask: pixels brighter than Bayer threshold light up with muted color; others drop to near-black
    on = (lum * 1.05 > thresh * 0.92).astype(np.float32)[:, :, None]
    # Keep moody dark color tint in lit halftone dots (authentic to Loupe screenshot!)
    lit = np.clip(arr * 0.88 + 0.04, 0.0, 1.0)
    dark = arr * 0.08 + np.array([0.02, 0.02, 0.025], dtype=np.float32)
    out = on * lit + (1.0 - on) * dark
    out_im = Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8))
    return out_im.resize((w, h), Image.Resampling.NEAREST)

def crop_cover(im: Image.Image, tw: int, th: int) -> Image.Image:
    w, h = im.size
    scale = max(tw / w, th / h)
    nw, nh = int(round(w * scale)), int(round(h * scale))
    im = im.resize((nw, nh), Image.Resampling.LANCZOS)
    x0 = (nw - tw) // 2
    # Slightly favor upper-center (y bias 0.35) so heads/faces aren't cropped
    y0 = int((nh - th) * 0.35)
    return im.crop((x0, y0, x0 + tw, y0 + th))

manifest = {}
for key, src in SOURCES.items():
    if not os.path.exists(src):
        print(f"MISSING: {key} -> {src}")
        continue
    with Image.open(src) as raw:
        im = ImageOps.exif_transpose(raw).convert("RGB")
        # Gentle editorial micro-contrast & clean color polish
        im = ImageEnhance.Contrast(im).enhance(1.06)
        im = ImageEnhance.Color(im).enhance(1.05)
        # Save landscape 1280x854 master AND 4:5 portrait card 640x800 (for Reelfolio Loupe!)
        land = crop_cover(im, 1280, 854)
        p_land = os.path.join(PHOTO_DIR, f"{key}.jpg")
        land.save(p_land, quality=90)

        card = crop_cover(im, 640, 800)
        p_card = os.path.join(PHOTO_DIR, f"{key}_card.jpg")
        card.save(p_card, quality=90)

        dith = make_bayer_dither(card, cell=4)
        p_dith = os.path.join(DITHER_DIR, f"{key}_card_dither.png")
        dith.save(p_dith)

        manifest[key] = {
            "land": f"assets/photos/{key}.jpg",
            "card": f"assets/photos/{key}_card.jpg",
            "dither": f"assets/photos_dither/{key}_card_dither.png",
        }
        print(f"OK {key}")

# Also extract crisp video frames from key 2026 SHKI video projects
VID_STILLS = [
    ("vid_ulitsy_pobedy", r"Z:\ФОТО ВИДЕО АРХИВ\_Смонтированные ролики\Город говорит. Улицы Победы. 5 Августа.mp4", "00:00:18"),
    ("vid_30_kadrov",     r"Z:\ФОТО ВИДЕО АРХИВ\_Смонтированные ролики\ШКИ г. Строитель за 30 кадров.mp4", "00:00:08"),
    ("vid_glazami",       r"Z:\ФОТО ВИДЕО АРХИВ\_Смонтированные ролики\ШКИ глазами студийцев.mp4", "00:00:22"),
]
for key, vpath, ts in VID_STILLS:
    if not os.path.exists(vpath):
        continue
    tmp_jpg = os.path.join(PHOTO_DIR, f"{key}_raw.jpg")
    subprocess.run([FFMPEG, "-y", "-ss", ts, "-i", vpath, "-frames:v", "1", "-q:v", "2", tmp_jpg], capture_output=True)
    if os.path.exists(tmp_jpg):
        with Image.open(tmp_jpg) as im:
            im = im.convert("RGB")
            crop_cover(im, 1280, 854).save(os.path.join(PHOTO_DIR, f"{key}.jpg"), quality=90)
            card = crop_cover(im, 640, 800)
            card.save(os.path.join(PHOTO_DIR, f"{key}_card.jpg"), quality=90)
            make_bayer_dither(card, cell=4).save(os.path.join(DITHER_DIR, f"{key}_card_dither.png"))
        os.remove(tmp_jpg)
        manifest[key] = {
            "land": f"assets/photos/{key}.jpg",
            "card": f"assets/photos/{key}_card.jpg",
            "dither": f"assets/photos_dither/{key}_card_dither.png",
        }
        print(f"OK video still {key}")

# Crop official SHKI logos from ШКИ_rus.png (3 variants horizontally laid out!)
logo_src = r"Z:\ФОТО ВИДЕО АРХИВ\ЧАТ GPT СЮДА ВСЕ СОХРАНЯЙ\стиль шки лого и тп\ШКИ_rus.png"
if os.path.exists(logo_src):
    with Image.open(logo_src) as lim:
        lim = lim.convert("RGBA")
        lw, lh = lim.size
        # Find horizontal bounding boxes of non-transparent chunks
        alpha = np.asarray(lim)[:, :, 3]
        col_has = np.where(alpha.max(axis=0) > 10)[0]
        # Split into contiguous horizontal runs
        splits = np.where(np.diff(col_has) > 40)[0]
        starts = np.r_[col_has[0], col_has[splits + 1]]
        ends = np.r_[col_has[splits], col_has[-1]]
        names = ["ring_solid", "ring_outline", "wordmarks"]
        for idx, (x0, x1) in enumerate(zip(starts, ends)):
            sub = lim.crop((int(x0), 0, int(x1) + 1, lh))
            bbox = sub.getbbox()
            if bbox:
                sub = sub.crop(bbox)
            nm = names[idx] if idx < len(names) else f"part_{idx}"
            sub.save(os.path.join(LOGO_DIR, f"{nm}_dark.png"))
            # Also create pure-white inverted variant for dark backgrounds!
            arr = np.asarray(sub).copy()
            # Keep alpha, invert RGB so black band becomes crisp white & white text stays transparent/dark
            inv = arr.copy()
            inv[:, :, :3] = 255 - arr[:, :, :3]
            Image.fromarray(inv).save(os.path.join(LOGO_DIR, f"{nm}_light.png"))
            print(f"Saved logo {nm}: {sub.size}")

with open(os.path.join(ROOT, "assets", "manifest.json"), "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2, ensure_ascii=False)
print(f"Prepared {len(manifest)} assets!")
