import os
import json
from PIL import Image, ImageOps, ImageDraw, ImageFont

ARCHIVE = r"Z:\ФОТО ВИДЕО АРХИВ"
OUT_DIR = r"c:\Users\PC\Desktop\моушн для итоги года в шки\shki_2026_motion\scout"
os.makedirs(OUT_DIR, exist_ok=True)

# Key authentic SHKI 2026 folders (excluding Алина мероприятие and official bureaucratic meetings)
PRIORITY_FOLDERS = [
    "ШКИ Фото",
    "День Открытых дверей ШКИ (18.04.2026)",
    "Конец года защита проектов",
    "Дипломы Дети",
    "шки вручени грамот",
    "Воронец 20.04.2026",
    "анимация 10.06.2026",
    "Анимашки 03.04",
    "Деревяшки 02.04",
    "17.06 Фото Пленер природы",
    "Фотоквест 01.07.2026",
    "Фестиваль Чабреца 04.07.2026",
    "День округа 12.09.2026",
    "Обучение маркетинг будущего 10.11.2026",
    "Алексеевская Шки и Шки Строитель 20.11.2026",
    "Мастер класс 19.11.2026",
    "Шаг за шагом 30.11.2026",
    "День рождения Деда Мороза",
    "Фото преподавателей",
    "Выпускной ДШИ 2026",
    "27.02.2026 мастер класс и беседа",
    "8 марта с мамами",
    "мАСТЕР КЛАСС 28.10.2026",
    "МК 29.10.2026",
]

catalog = {}

for folder in PRIORITY_FOLDERS:
    fpath = os.path.join(ARCHIVE, folder)
    if not os.path.isdir(fpath):
        continue
    imgs = []
    vids = []
    for root, _, files in os.walk(fpath):
        for fn in sorted(files):
            ext = os.path.splitext(fn)[1].lower()
            full = os.path.join(root, fn)
            if ext in (".jpg", ".jpeg", ".png"):
                imgs.append(full)
            elif ext in (".mp4", ".mov"):
                vids.append(full)
    catalog[folder] = {"img_count": len(imgs), "vid_count": len(vids), "sample_imgs": [], "sample_vids": vids[:5]}
    if imgs:
        # Pick up to 6 evenly spaced images across the folder
        n = min(6, len(imgs))
        idxs = [int(i * (len(imgs) - 1) / max(1, n - 1)) for i in range(n)] if n > 1 else [0]
        catalog[folder]["sample_imgs"] = [imgs[i] for i in idxs]

# Build contact sheets (4 columns x 6 rows = 24 thumbs per sheet, 400x260 per cell)
all_samples = []
for folder, info in catalog.items():
    for i, p in enumerate(info["sample_imgs"][:4]):  # 4 per folder for fast overview
        all_samples.append((folder, i, p))

cell_w, cell_h = 420, 280
cols, rows = 4, 6
per_sheet = cols * rows

for s_idx in range(0, len(all_samples), per_sheet):
    chunk = all_samples[s_idx : s_idx + per_sheet]
    sheet = Image.new("RGB", (cols * cell_w, rows * cell_h), (14, 14, 16))
    draw = ImageDraw.Draw(sheet)
    for k, (folder, idx, p) in enumerate(chunk):
        r, c = divmod(k, cols)
        x0, y0 = c * cell_w, r * cell_h
        try:
            with Image.open(p) as im:
                im = ImageOps.exif_transpose(im).convert("RGB")
                w, h = im.size
                orient = "H" if w >= h else "V"
                im.thumbnail((cell_w - 12, cell_h - 36), Image.Resampling.BILINEAR)
                iw, ih = im.size
                sheet.paste(im, (x0 + (cell_w - iw) // 2, y0 + 28 + (cell_h - 36 - ih) // 2))
                label = f"{folder[:28]} [{idx}] {orient} {w}x{h}"
        except Exception as e:
            label = f"ERR {folder[:20]}: {str(e)[:20]}"
        draw.rectangle([x0, y0, x0 + cell_w, y0 + 26], fill=(24, 24, 28))
        draw.text((x0 + 8, y0 + 6), label, fill=(240, 240, 240))
    out_p = os.path.join(OUT_DIR, f"sheet_{s_idx // per_sheet + 1:02d}.jpg")
    sheet.save(out_p, quality=82)
    print(f"Saved {out_p} ({len(chunk)} thumbs)")

with open(os.path.join(OUT_DIR, "catalog.json"), "w", encoding="utf-8") as f:
    json.dump(catalog, f, indent=2, ensure_ascii=False)
print("Done scouting", len(catalog), "folders,", len(all_samples), "samples")
