# ШКИ Строитель — Итоги 2026 (Motion Video Project)

Полноценный 60fps моушн-ролик **«Школа креативных индустрий г. Строитель — Итоги 2026»** (`1920×1080`, `16:9`, `1:23.8`), собранный кодом на HTML5 Canvas 2D + Playwright Chromium + FFmpeg 7.1 по стандартам [`obsion-motion-skill-v2`](./obsion-motion-skill-v2/README.md) без After Effects.

> **Для ИИ-агента:** начни с чтения [`AGENT_PROMPT.md`](./AGENT_PROMPT.md) — там собраны все референсы, строгие правила стиля, структура сцен, бит-сетка `139.00 BPM`, проверенные факты из ВК и команды рендера.

## Структура репозитория

```text
.
├── AGENT_PROMPT.md                  # Полный системный промпт и гайд для ИИ-агента
├── README.md                        # Описание проекта и быстрый старт
├── obsion-motion-skill-v2/          # Пакет скиллов моушн-дизайна (AE standards, motion-doctrine, cut-the-curve, oversized-cursor, seam-craft)
└── shki_2026_motion/
    ├── ledger.json                  # Векторный реестр швов и переходов
    ├── sfx_timeline.json            # Таймлайн 83 студийных фоли-SFX под 139 BPM
    ├── assets/
    │   ├── audio/                   # track.mp3 + beat_grid.json (139.00 BPM)
    │   ├── brand/                   # Официальный 3D-логотип-кольцо ШКИ (светлая/тёмная версии)
    │   ├── fonts/                   # Golos Text + JetBrains Mono (локальные woff2)
    │   ├── photos/                  # Отобранные фото детей, мероприятий и преподавателей ШКИ
    │   ├── photos_dither/           # 4px Bayer-дизеринг спрайты для Reelfolio Loupe
    │   └── sfx/clean/               # Очищенные студийные SFX с точным anchor_offset
    ├── scripts/
    │   ├── render.py                # Единый рендерер (--mode probe / render / qa)
    │   ├── analyze_beat_grid.py     # Анализ BPM, фазы и тактов трека
    │   ├── prepare_assets.py        # Кроп фото и генерация 4px Bayer-дизеринга
    │   ├── import_hki_assets.py     # Импорт фото студий/преподавателей, шрифтов и SFX
    │   └── polish_sfx.py            # Выравнивание транзиентов и EQ для SFX
    ├── web/
    │   ├── index.html               # Хост 1920x1080 с непрозрачным фоном #070708
    │   ├── engine.js                # 60fps 3D-камера, AE Speed Graph, глобальные пиксель-переходы, Deep Glow, 35mm grain
    │   ├── stage1.js                # Акт 1 (0:00–0:13.9): Интро + Pin 1 (6 пиксельных слов из силуэта) + 2.5D + Итоги 2026
    │   ├── stage2.js                # Акт 2 (0:13.9–0:27.7): Reelfolio Loupe с живыми фото детей
    │   ├── stage3.js                # Акт 3 (0:27.7–0:41.5): Цветной Grid Displacement + 8mm 3D-купол + Stillness
    │   ├── stage4.js                # Акт 4 (0:41.5–0:48.4): Pin 3 Кобальт #0047FF + синие фото ШКИ + главные цифры
    │   ├── stage5.js                # Акт 5 (0:48.4–1:09.1): Pin 5 Коллаборации (3D-пролёт) + Reelfolio Hover (Преподаватели)
    │   └── stage6.js                # Акт 6 (1:09.1–1:23.8): Финальные тезисы + 3D-стена + чистый монолит ШКИ Строитель
    └── out/probes/                  # Контакт-листы для визуальной проверки каждого акта
```

## Быстрый старт (локальный рендер)

Требования: **Python 3.10+**, `playwright` (+ Chromium), `pillow`, `numpy`, `imageio-ffmpeg`.

```powershell
# 1. Быстрая визуальная проверка любого отрезка (16-кадровый контакт-лист за ~10 сек)
python shki_2026_motion/scripts/render.py --mode probe --t0 0.25 --t1 13.75 --name check_act1

# 2. Полный непрерывный мастер-рендер 1920x1080 @ 60fps (3 субкадра motion blur + 83 SFX в -14 LUFS)
python shki_2026_motion/scripts/render.py --mode render --t0 0.0 --t1 83.8268 --name SHKI_STROITEL_ITOGI_2026_V2_1080p60 --fps 60 --subframes 3 --fade-out 0.65
```
