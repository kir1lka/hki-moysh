# OBSION Motion Design Skill Pack (v2)

Набор скиллов для нейросетей (Claude Code, Antigravity / Gemini, Cursor, Codex), который использовался в эксперименте **Gemini Neon vs GPT-6.2 Sol** для сборки моушн-эдитов и анимаций кодом (HTML / Canvas / GSAP + звук) без After Effects.

## Что внутри

- `ae-motion-edit-standards/` — главный продакшн-стандарт (26 KB): 3D-камера, кривые скорости (logarithmic zoom, damped springs), оптический композитинг, бесшовные переходы, система саунд-дизайна (VO / Music / SFX стемы) и визуальный QA.
- `motion-doctrine/` — законы непрерывного движения камеры и векторов, чтобы ролик ощущался как единый пролёт, а не презентация из слайдов.
- `cut-the-curve/` — каталог бесшовных переходов по кривой скорости (zoom-through, inverse zoom, waterfall entry, nudge curve, rack-focus blur).
- `oversized-cursor/` — приёмы работы с крупным курсором, кликами-триггерами и ведением взгляда зрителя.
- `seam-craft/` — технические правила стыковки сцен без белых вспышек и провалов экспозиции.

## Как подключить за 30 секунд

1. Распакуй архив и перенеси папки скиллов в директорию скиллов твоего агента:
   - **Antigravity / Gemini / Codex:** `.agents/skills/` в корне проекта (или глобально `~/.agents/skills/`)
   - **Claude Code:** `.claude/skills/`
   - **Cursor:** `.cursor/skills/` (или подключи `SKILL.md` как Rule)
2. В промпте прикрепи 3–5 референсов (например, с Pinterest), трек и напиши:
   *«Используй скиллы `ae-motion-edit-standards` и `motion-doctrine`. Сделай 30-секундный моушн-эдит под этот трек с обработкой звука под бит, плавной 3D-камерой и бесшовными переходами.»*

Канал OBSION: https://t.me/OBSION_MAIN
