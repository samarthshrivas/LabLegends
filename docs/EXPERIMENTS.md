# Experiment Catalogue and Scientific Integrity

## Implementation policy
The invention disclosure proposes adjustable-variable simulations in Physics, Chemistry and Biology and names examples such as temperature, concentration, mass, voltage and light intensity. It does not provide validated equations for each experiment.

Every simulation added to the product must:
1. name the scientific model and version;
2. document assumptions, units and valid ranges;
3. cite a suitable textbook, standard or reviewed source in the mission content;
4. include unit tests for known values and boundary conditions;
5. distinguish idealized simulation from real-world behaviour;
6. avoid unsafe procedural instructions for real hazardous experiments.

## MVP simulation candidates

### Physics — Ohm's Law circuit
- Inputs: voltage (V), resistance (Ω).
- Output: current (A).
- Model: `I = V / R`, for `R > 0`.
- Controls: voltage and resistance sliders with units.
- Observations: displayed voltage, resistance and calculated current.
- Learning objective: explain how current changes when voltage or resistance changes while the other variable is held constant.
- Limitations: ideal DC resistor; excludes temperature dependence, internal resistance and non-ohmic components.

### Chemistry — Dilution simulator
- Inputs: initial concentration `C1`, initial volume `V1`, final volume `V2`.
- Output: final concentration `C2`.
- Model: `C1 × V1 = C2 × V2`, assuming conserved solute amount and compatible units.
- Controls: initial concentration and volumes.
- Learning objective: predict and explain how concentration changes when solvent is added.
- Limitations: ideal dilution; no activity coefficients, reaction, evaporation or volume contraction.
- Safety: virtual model only. Do not present as instructions to prepare or handle chemicals.

### Biology — Photosynthesis factors (conceptual model)
- Inputs: light intensity and CO₂ availability within bounded ranges.
- Output: relative photosynthesis rate, not a real-world measured rate.
- Use a clearly documented saturating response model, reviewed before release by a subject expert. Do not label arbitrary model values as empirical measurements.
- Learning objective: identify limiting factors and explain why increasing one factor eventually stops increasing the modelled rate when another factor is limiting.
- Include an explicit “conceptual model” label and assumptions.

## Future mission ideas from the disclosure
- contaminated water investigation (cross-subject evidence mission);
- satellite power loss (energy/electricity);
- planetary motion;
- nuclear decay (virtual-only);
- particle collisions (virtual-only);
- ecosystem change over long time scales (virtual-only);
- hazardous reaction scenarios (virtual-only, no real-world procedure).

## Simulation UI requirements
- Parameter controls show units, current value and allowed range.
- Include a reset button and a run button.
- Results appear as labelled observations and, where meaningful, a chart.
- Show which variables were changed between runs.
- Keep a run history so students can compare outcomes.
- Include a 2D fallback for any optional 3D scene.

## Implementation status — 2026-11-30
- [x] **Physics (4 models):**
  - `physics.ohms-law` (`1.0.0`): `I = V / R` (voltage 1–24 V, resistance 1–100 Ω; ideal DC resistor, excludes temperature dependence, internal resistance and non-ohmic components).
  - `physics.newtons-second-law` (`1.0.0`): `F = m · a → a = F / m` (applied force 1–50 N, mass 1–25 kg, playback speed 0.5–2.0×; frictionless horizontal track, excludes rolling resistance and air drag).
  - `physics.projectile-motion` (`1.0.0`): `vₓ = u cos(θ)`, `vᵧ = u sin(θ) − gt`, `x = u cos(θ)t`, `y = u sin(θ)t − 0.5gt²` (velocity 5–50 m/s, launch angle 5–85°, gravity 1.6–25.0 m/s²; level-ground ideal projectile motion, explicitly excludes air resistance, wind and spin).
  - `physics.reflection-of-light` (`1.0.0`): `θᵣ = θᵢ` measured from the perpendicular normal (incidence angle 0–85°, wavelength 400–700 nm; ideal flat specular plane mirror, excludes diffuse scattering, absorption and refraction).
- [x] **Chemistry (4 models):**
  - `chemistry.dilution` (`1.0.0`): `C₁V₁ = C₂V₂` (stock 0.1–2.0 mol/L, `V₁` 10–250 mL, `V₂` 10–500 mL; ideal conserved-solute dilution, virtual-only).
  - `chemistry.acid-base-titration` (`1.0.0`): ideal monoprotic strong acid (25.0 mL analyte, 0.05–0.50 mol/L) + strong base (0.05–0.50 mol/L, titrant 0–60 mL) charge-balance model at 25 °C (`Kw = 1.0 × 10⁻¹⁴`); virtual-only, not a real laboratory procedure.
  - `chemistry.reaction-rate` (`1.0.0-conceptual`): conceptual Arrhenius + first-order conversion model (`Ea = 45 kJ/mol`, `k_ref = 0.035 s⁻¹` at 25 °C; temperature 10–80 °C, concentration 0.2–2.0 mol/L, duration 5–60 s); particle visuals are illustrative, not molecular measurements.
  - `chemistry.electrolysis` (`1.0.0`): virtual aqueous `CuSO₄(aq)` cell (`V_th = 1.20 V`, `I = max(0, V − 1.20) · 0.60 · C`, Faraday's law `m = MIt / (nF)` with `M = 63.546 g/mol`, `n = 2`, `F = 96 485 C/mol`; voltage 0–12 V, concentration 0.2–2.0 mol/L, duration 30–600 s); virtual-only, not a practical lab procedure.
- [x] **Biology (4 conceptual models — all `pending-subject-review`):**
  - `biology.photosynthesis-limiting-factors` (`0.1.0-conceptual`): saturating two-factor response (light 0–2000 µmol m⁻² s⁻¹, CO₂ 0–1200 ppm; relative units, pending subject-expert review).
  - `biology.osmosis` (`0.1.0-conceptual`): conceptual plant-cell tonicity & protoplast volume model (external 0.00–1.00 mol/L, internal 0.10–0.80 mol/L; hypotonic/turgid, isotonic/flaccid, hypertonic/plasmolysed; excludes elastic wall modulus and active ion transport).
  - `biology.heart-circulation` (`0.1.0-conceptual`): simplified educational double-circulation model (40–180 BPM, playback speed 0.5–2.0×, fixed 70 mL/beat stroke volume; not a clinical simulator).
  - `biology.mendelian-genetics` (`0.1.0-conceptual`): single-locus autosomal complete-dominance pea flower model (`P` purple / `p` white; parent genotypes `pp`/`Pp`/`PP`, sample size 4–100, trial 1–20; excludes incomplete dominance, linkage, polygenic traits and environment).
- [x] All 12 models are unit-tested, registered in `src/domain/experiments/index.ts`, and playable through interactive 2D SVG stages, charts, run history and changed-variable comparisons.
- [x] 2D SVG is the default renderer; WebGL capability detection is present. Phaser/Three.js renderers are not implemented yet.
- [ ] Optional 3D/VR renderer planned: Three.js + React Three Fiber + `@react-three/xr` behind capability checks, with WebXR headset controls later. It will render the same deterministic model outputs; 2D SVG remains the fallback.
