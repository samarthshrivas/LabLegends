# UX and Visual Design Direction

## Product feel
A premium science-adventure interface: curious, immersive and playful, but credible enough for schools. Avoid a generic admin template or a noisy arcade aesthetic.

## Visual language
- Carbon Slate OKLCH dark instrument theme paired with Daylight Lab Paper OKLCH light theme (`--bg`, `--panel`, `--panel-strong`, `--stage-surface`), hairline borders, and zero neon blur orbs or starfield noise.
- Restrained subject accents: Physics cyan, Chemistry amber-gold, Biology emerald, and primary clinical cyan (`--primary`).
- Use clear typography (`Space Grotesk`, `Inter`, `JetBrains Mono` tabular numerals), strong hierarchy, refined `8px`/`12px`/`16px` radii, and readable scientific Unicode units.
- Use cards for mission discovery, but keep the active lab workspace focused and uncluttered.
- Use subtle motion only when it explains state; respect reduced-motion settings (`prefers-reduced-motion`).

## Key screens
### Student home
- Greeting and current level/XP.
- “Continue mission” primary action.
- Subject cards and mission progress.
- Recent badges and a small weekly activity summary.

### Mission briefing
- Story title and narrative.
- Mission objective, concepts, estimated effort and subject.
- “Start investigation” action.
- A visible note that the experiment is simulated.

### Lab workspace
- Interactive 2D SVG apparatus (`viewBox="0 0 560 270"`) with theme-tokenized materials/liquids and a separate HTML Stage Toolbar for guidance tips and quick steppers.
- Variable controls with keyboard-accessible sliders, `-`/`+` steppers, and validated numeric inputs.
- Run/reset controls paired with a tabbed Analysis deck (`Readings` | `Curve` | `Log`) on desktop.
- Hypothesis/justification panel, visible before decisive run, with mobile `Notebook` | `Apparatus` | `Data` tab switching so learners can reach Hypothesis before run controls at narrow widths.
- Evidence comparison and progressive hint panel.

### Results
- Mission status and reasoning score breakdown.
- Feedback by rubric criterion.
- Observation/evidence recap.
- Retry and continue actions.
- XP/badge earned, if eligible.

### Teacher dashboard
- Class selector and summary metrics.
- Mission completion table.
- Concept mastery and misconception categories.
- Student-level details restricted to authorized class.
- CSV export.

## Accessibility
- Keyboard-operable controls and scenes where possible.
- Do not encode correctness only by colour.
- Label sliders and include numeric input alternatives.
- Provide text equivalents for visual outcomes.
- Captions/transcripts for any audio.
- Minimum readable contrast and visible focus.

## Implementation status — 2026-12-03
- [x] Carbon Slate dark & Lab Paper light OKLCH themes, mission cards, split lab workbench, role-aware sidebar profile, and mobile (`390×844`) responsive layouts.
- [x] Multi-subject interactive Hero Exhibit on `/` (`Optics bench`, `Titration curve`, `Greenhouse signal`), editorial Learning Loop & Subject SVG artwork, plus 12 interactive 2D SVG experiment stages with non-overlapping HUD/toolbars and calibrated visual cues.
- [x] Student home, mission briefing, lab, results, progress and teacher screens (with mobile-safe roster table cells).
- [x] Keyboard-accessible stage hotspots, sliders with `id`/`name` numeric inputs, visible focus styles, reduced-motion CSS and offline indicator.
- [x] First-timer tutorial with guided entry points.
- [ ] Formal screen-reader pass and low-end device performance pass.
- [ ] Audio captions/transcripts are not applicable yet because the MVP has no audio.
