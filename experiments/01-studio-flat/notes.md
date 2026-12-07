# Scenario S1 — Baseline Studio Flat (35 m²)

## Brief / Prompt

Verbatim brief from [README.md](../../README.md):

```text
Design a studio flat of about 35 m² for one person. It needs one main living/sleeping room, a separate bathroom, and a small entrance hall with the front door. Put a kitchenette along one wall of the main room. The main room needs at least one window.
```

### Home Checklist Assumptions (Step 3 of `archlang-brief-to-plan`)
1. **Entrance coats / shoes**: Drawn — added `shoe_cabinet` (`hall_coats`, 800×300 mm) along `hall.left` (kept well clear of `d_front`, `d_bath`, and `d_studio` swings).
2. **Wardrobe**: Drawn — added `wardrobe` (`studio_wardrobe`, 1400×600 mm) along `studio.left` so the studio has clothes storage without relying on `archlang finish` (which skips partially furnished rooms).
3. **Laundry**: Drawn — added an integrated `washer` (`k_washer`, 600×600 mm) at the east end of the `studio.top` kitchenette run, keeping 600 mm counter landing (`k_counter`) beside `k_stove`.
4. **General storage**: Covered by `studio_wardrobe` + `hall_coats` + kitchenette cabinetry rather than adding a 4th room (preserves the brief's 3-room layout).
5. **Bathrooms**: 1 separate bathroom (`bath`) furnished with `shower` (900×900 mm), `wc` (400×700 mm), and `basin` (500×400 mm).

---

## Iterations & Tool Calls

- **Commands / tool calls to first clean compile (`0 E_*`):**
  - **Stage 1 (`rooms`)**: 1 (`validate --stage rooms --json` → `ok: true`, `at_stage.clean: true`, 3/3 `keep`s holding).
  - **Stage 2 (`walls`)**: 1 (`validate --stage walls --json` → `ok: true`, `at_stage.clean: true`).
  - **Stage 3 (`openings`)**: 3 (`compile -o plan.svg --json`, `validate --stage openings --json`, `describe --select ...` → `ok: true`, `at_stage.clean: true`).
  - **Stage 4 (`fixtures`)**: 1 initial `validate --stage fixtures --json` hit `E_FACING_SYMMETRIC` on `coffee_table`, fixed in 1 edit → clean compile (`ok: true`, 0 `E_*`, 1 `W_FURN_CLEARANCE` warning); 1 more edit (`studio_wardrobe` `offset 1800` → `2100`, width `1500` → `1400`) cleared `W_FURN_CLEARANCE` (`at_stage.clean: true`, 0 warnings).
  - *Cumulative authoring calls to clean compile (all rooms/openings/fixtures):* **6 validation/compile calls** across Stages 1–4 (**2 source edits** during Stage 4).
- **Commands / tool calls to clean finish (`0 unresolved W_*`):**
  - 1 probe of `finish --only furnish --dry-run --json` (on empty rooms before manual furnishing), 1 `finish --dry-run --json`, 1 `finish --json` → 0 `W_*` (`validate --strict` passed on first run after `finish`).
- **Post-finish visual-fix iteration:**
  - Inspecting `preview.png` caught 2 real visual defects not flagged by lint: `studio_bed` slightly overlapped the south jamb of `w_studio_e`, and `studio_table` was left-aligned rather than centered under `studio_sofa`. Applied 1 edit (moved `w_studio_e` to `at 1700 from start`; shifted `studio_table` to `(4700, 2900)`), then re-ran `compile`, `validate --strict`, `lint --profile residential-basic --strict`, `validate --intent`, `score --brief`, `preview`, `preview --review`, and `link`.
- **Total loop breakdown:**
  1. Stage 1 `rooms`: `validate --stage rooms --json` → clean (`held_back: 10`).
  2. Stage 2 `walls`: `validate --stage walls --json` → clean (`held_back: 6`).
  3. Stage 3 `openings`: `compile`, `validate --stage openings --json`, `describe` → clean (`held_back: 1`).
  4. Stage 4 `fixtures`: `finish --only furnish --dry-run` probe → authored fixtures → `validate --stage fixtures` (`E_FACING_SYMMETRIC`) → `fix --dry-run` (`unresolved`) → manual fix → `validate --stage fixtures` (`W_FURN_CLEARANCE`) → `repair` (`changed: false`) → manual fix (`wardrobe` offset) → `validate --stage fixtures` clean (`0` warnings).
  5. Stage 5 `finish` & hard gates: `finish --dry-run` → `finish` → `compile` SVG/TXT → `validate --strict` → `lint --profile residential-basic --strict` → `validate --intent --feedback` → `score --brief` → `preview` + `preview --review` + `link`.
  6. Visual inspection pass: 1 targeted edit for window/bed clearance + coffee-table centering → re-verified all hard gates, previews, and playground link.
  7. Post-clean benchmark & regional comparison pass (run once, no iteration): `accessibility-advisory`, `uk-residential-advisory` (lint + taste), `generic` (taste), `us-residential-advisory` (lint + taste), `cn-residential-advisory` (lint + taste).

---

## Context & Self-Docs Loaded

| Artifact / Command | Purpose | Bytes |
| --- | --- | --- |
| `archlang context --level starter` | Cold-start minimal language & loop overview | 3,128 |
| `archlang spec` | Full single-page language grammar & rules | 30,301 |
| `archlang validate/lint/score/preview/link/finish/repair --help` | Per-command flag & exit-code reference | ~15–20 KB total across calls |
| `archlang lint --rules --profile residential-basic --json` | Hard-gate residential lint threshold values & provenance | 14,888 |
| `read_resource archlang://intent-schema` | `intent.json` schema & brief-grounding rules | 14,563 |

---

## Diagnostics & Auto-Fix Outcomes

- **Errors/warnings encountered (`E_*`, `W_*`):**
  - `E_FACING_SYMMETRIC` (×1, Stage 4): `coffee_table` has no front, so `facing studio_sofa` was rejected; diagnostic pointed directly to putting `facing` on `studio_sofa` instead.
  - `W_FURN_CLEARANCE` (×1, Stage 4): `"fridge" needs 550 mm of clear space in front but "wardrobe" leaves 350 mm (200 mm short)`. Actionable hint gave exact 200 mm move distance.
  - *(Observed on `accessibility-advisory` benchmark only)* `W_PATH_TOO_NARROW` (×2): `d_front`, `d_bath`, and `d_studio` at `width 900` yield `estimatedClearWidth: 840` mm (60 mm below the 900 mm accessibility path threshold).
- **`fix` / `repair` / `finish` outcomes:**
  - `archlang fix --dry-run --json` on `E_FACING_SYMMETRIC`: `passes: 0`, `applied: []`, `unresolved: ["E_FACING_SYMMETRIC"]` (not machine-applicable; required 2-line manual edit).
  - `archlang repair -o /tmp/s1-repaired.arch --json` on `W_FURN_CLEARANCE`: `changed: false`, `unresolved: []`. `repair` only resolves wall/doorway/swing overlaps, not front-of-fixture clearance conflicts (`W_FURN_CLEARANCE`).
  - `archlang finish --only furnish --dry-run --json` (probed on empty Stage 3 plan):
    - Proposed `sofa` + `coffee_table` for `studio` (`uses living`) — understandably unaware of the brief's kitchenette or bed.
    - Left `bath` empty in `unresolved[]` because `grid 100` would trigger `W_GRID_SNAPPED` on the default `basin` placement.
    - Left `hall` empty with `scope: "outside-table"` (`uses hall` has no furnish template).
  - `archlang finish --dry-run --json` (after manual furnishing) & `archlang finish --json`: cleanly added `paper A3 landscape`, `scale 1:50`, `dims auto all`, `schedule rooms`, `legend`, and `title { project "35 m² Studio Flat" }` with `unresolved: []` and zero edits to existing rooms/furniture.
- **No oscillation or false advice observed** in `fix`, `repair`, or `finish`.

---

## Profile & Intent Results

### Hard Gates & Intent Contract
- `validate --strict`: **PASS** (`ok: true`, exit `0`, 0 errors, 0 warnings; all 3 `keep` constraints hold: `min clear studio 3500` → `4750 mm`, `min clear bath 1800` → `2150 mm`, `equal width bath hall` → `residual 0`).
- `lint --profile residential-basic --strict` *(hard gate)*: **PASS** (`ok: true`, exit `0`, 0 warnings; `orientation` skipped because no `site` block was declared).
- `validate --intent intent.json --feedback`: **PASS** (`ok: true`, exit `0`, `satisfied: 6/6`, `grossInternalAreaM2: 35 m²`, `residual: 0`, `violations: []`).
- `score --brief intent.json`: `ok: true`, `score: 1` (`6/6`; `rooms: 1`, `labels: 1`, `area: 1`, `adjacency: null`).

### Measured Room Areas (`describe --json`)
- **Gross internal area** (`totals.gross_internal_area_m2`): **35.00 m²** (`35` m²) — exact match to the brief's *"about 35 m²"* (`31.5–38.5 m²` band).
- **Totals**: `floor_area_m2` (centreline) = **37.44 m²**; `net_floor_area_m2` (wall-band deducted) = **34.29 m²**.
- **Per room**:
  - `bath` ("Bathroom", `uses bath`): `area_m2` **5.98 m²**, `net_area_m2` **5.27 m²**
  - `hall` ("Entrance Hall", `uses hall`): `area_m2` **5.98 m²**, `net_area_m2` **5.27 m²**
  - `studio` ("Living / Sleeping", `uses living`): `area_m2` **25.48 m²**, `net_area_m2` **23.75 m²**

### Standard Benchmarks & One-Time Regional Comparison
- `lint --profile accessibility-advisory` *(benchmark)*: **2 warnings** (`W_PATH_TOO_NARROW` ×2) — `d_front`, `d_bath`, `d_studio` (`width 900` → `estimatedClearWidth: 840` mm vs. `900` mm minimum). Hint explicitly suggests `width 1000` on those doors.
- `lint --profile uk-residential-advisory` *(benchmark)*: **0 warnings** (`ok: true`).
- `lint --profile us-residential-advisory` *(S1 comparison)*: **0 warnings** (`ok: true`).
- `lint --profile cn-residential-advisory` *(S1 comparison)*: **0 warnings** (`ok: true`).
- `score --taste generic` / `uk-residential-advisory` / `us-residential-advisory` / `cn-residential-advisory`:
  - All four taste profiles scored **0.7322** (`uncapped: 0.7322`, `capped: false`, `coverage.weight`: **8/14** assessable; `R3`, `R11`, `R15`, `R17`, `R20`, `R39` skipped as `too-few-items`).
  - Regional difference observed: `cn-residential-advisory` evaluated `R7` (`daylight-ratio`) against `GB 50096-2011 7.1.5` (`>= 14.29%`), whereas `generic` / `uk` / `us` evaluated `R7` against `IRC R303.1` (`>= 8%`). Measured studio glazing ratio (`3.96 m² / 23.75 m² = 16.67%`) passed both.
  - **Advice codes emitted (`A_*`) across all four profiles** *(not errors; plan was not edited for taste)*:
    1. `A_FURNITURE_USE_MISMATCH` (`R6`, `score: 0.4286`, 3/7 matched): `k_fridge`, `k_sink`, `k_stove` want a `kitchen` use and `studio_bed` wants a `bedroom` use, because ArchLang rooms take a single primary `uses` keyword (`uses living`) and cannot tag a studio room as multi-use (`living + kitchen + bedroom`).
    2. `A_COMMON_AREA_PERIPHERAL` (`R14`, `score: 0.5`): `"Living / Sleeping"` ranks 2 of 3 by total depth (`5`) behind `"Entrance Hall"` (`3`), which is structurally inevitable when the brief requires a separate entrance hall between the front door and the main room (and `R38` `entrance-room` scores `1.0` specifically because of `Entrance Hall`).
    3. `A_DOOR_OFF_CORNER` (`R16`, `score: 0`): `d_bath` jamb stands `650 mm` from the bathroom's nearest corner (`<= 600 mm` threshold for rooms `< 15 m²`).

---

## Visual Inspection & Human Sign-Off

- **Playground link:** [Open in ArchLang Playground](https://playground.archlang.uk/#z=lZbrbtNIFMe_9ymOioRAoqW5lXZXfAiroiJ1QaIVfIzG9nEyW8cTZsbYAvFS-wg8Gf-5JU7SbBep9Yzn8jv346wqUdPxaELLn__SrW0KqehtJewxfT8iamppDS2XmM61LGhwdoZprbRdULPCdCVWrGk6ImAKk-MNixgrpsEfE3e4kEtDorGKRFX5zQUXDfa1UkuDhYrnXBdHfmbp7sPd9Gb2mV7Tq6EXtlm8xuJks3h79fHTu7-u_NnhaL38Znp37Y8Oz9drf0_fvffnEv1kczseuZ7eBAlJ1kkkOcWcqiSL15mA3cLSs7MXdPacjPzGPTW6JLsSGVd0_Aan3c1jagwbcpd7rAXcQTinWr-zD4saRdhVbbWoc6Zr3IvERfBoIpoQPS3nC3uiyh422t-tjYvQG_lV1nN6SbcV8wrTCK78urO8hQhDpYYEHy_izrKWShMCgehrK61UtU8MF2yFHahSzHCltoQdp-RppqwFAq7LuQaAWllAuUswTOtUkDUSJNqzgXgLMrYtcwARsoxSFLZQF5MtVHT2BhWdsweL649oFk45f8i6QMSAbCNyZpyVYZ7sDIzBhU_AB65w74oPl5M_eAWZ3tPGwq8JMtmDePsBcONpxWU6ehFi8IRS4lEpO9todlVWNhq1jJeUxzOzUC3sjYOso1_rfAGfWbU6CZqVVWNiGsEp3aVXZ5_W5oQ_MReyNjaoBgapsjSornPnTocYA-HsjOIeRGXC-G333AIGhSLSeTcw4aFu3GN6H6zrxUfaWKXFnHfFub1ZrgR6HNzAs1xksgY7SfW56z2chI6SUEjvRkGoT1svNPbPe2nR5ACyjKankEQx1s4jz8Yut5Y-SfjPBO7FHZW7Of58V-V7VJYs5kxxSKr2JOz6HJPuPKi6zuMdJlx9n9QOL4e52z54BJyrxldVGg9j0U9-Q1-rvjKF538gf8cFrTALV_5hOAwdDQ9D-0lgYkulp4eyLzaDVuhCq4xpPdkR3k_A4SBJH4wfsynyM0bLxP_6XKrx0Kz2y3wACzsXji17wjeBhGZxQJAVGT7rOTRlji_uWzlGvb-gIbI-fjFhwv_T3KhSkH94zshxXNknzkXoR1SKXK6LLEreCso9QkFLLOUVC53cMAqtdWfTd8HYuv0Wf2lEFVus34yfKXz5IOc7rbT6h3P78I-oH0c_jn4B&edit)
- **Rendered previews inspected:**
  - [plan.svg](plan.svg) (36,097 B)
  - [preview.png](preview.png) (130,386 B, 1600 px wide)
  - [review.png](review.png) (124,733 B, 0 rings / 0 close-ups)
  - [plan.txt](plan.txt) (3,155 B ASCII fallback)
- **Agent visual findings:**
  - **Pass 1 caught two layout/visual issues** that passed `--strict` lint silently: (1) `w_studio_e` overlapped the foot of `studio_bed` by ~250 mm, and (2) `studio_table` (`at (4300, 2900)`) was flush-left instead of centered under `studio_sofa` (`at (4300, 1800)`). Both were fixed cleanly before final renders.
  - **Final `preview.png` & `review.png`:** Crisp A3 landscape 1:50 sheet with readable title block, room schedule (reporting both `AREA (CENTRELINE, m²)` and `NET AREA (m²)`), legend, scale bar, and north arrow. All 13 fixture/furniture symbols (`shower`, `wc`, `basin`, `shoe_cabinet`, `fridge`, `kitchen_sink`, `counter`, `stove`, `washer`, `wardrobe`, `bed`, `coffee_table`, `sofa`) are properly oriented and legible with zero collisions. One minor drafting blemish remains from `dims auto all`: the `100` partition-wall thickness callout inside `bath|studio` touches the right border of `bath_shower`. In `review.png`, the access-graph centroid markers sit over the `"Bathroom"` / `"Entrance Hall"` labels and the back edge of `studio_sofa`.
- **Human sign-off:** Approved ("Experiment studio flat lgtm") on 2026-12-07.

---

## Per-Dimension Ratings & Key Footguns *(S1 Scope)*

| Lens | Dimension | Rating (R/A/G) | Evidence / Justification |
| --- | --- | --- | --- |
| Lens 1 | Brief Fidelity | **Green** | `validate --intent` 6/6 (`score: 1.0`), `grossInternalAreaM2` = `35.00 m²` exact, all 3 rooms reachable from `d_front`, kitchenette and 2 main-room windows present. |
| Lens 1 | Architectural & Visual Quality | **Amber** | Final `preview.png` is crisp and passes `validate --strict` + `residential-basic` + `uk`/`us`/`cn` lint with 0 warnings, **but** agent visual inspection was needed to catch bed/window overlap and off-center coffee table, and `dims auto all` places a `100` wall callout touching `bath_shower`. |
| Lens 1 | Edit Safety & Constraint Preservation | *Preliminary / Deferred to S2* | `keep` invariants evaluated accurately across Stages 1–5 (`min clear` adjusted cleanly from 4900 → 4750 mm once walls were added); `impact --set`/`--lock` stress-tested in S2. |
| Lens 1 | Export Usability | *Preliminary / Deferred to S4* | `svg`, `png`, `txt`, and playground `link` all worked cleanly in S1; `pdf`, `dxf`, and `takeoff` evaluated in S4. |
| Lens 2 | Context & Discovery Economy | **Green** | `context --level starter` (3,128 B) + `spec` (30,301 B) + `--stage` + `describe --select` kept every turn compact without loading the 185 KB full context. |
| Lens 2 | Feedback-Loop & Auto-Fix Reliability | **Amber** | Diagnostic precision is high (`E_FACING_SYMMETRIC` and `W_FURN_CLEARANCE` gave exact spans and actionable fixes), **but** `fix` could not handle `E_FACING_SYMMETRIC`, `repair` was a no-op (`changed: false`) on `W_FURN_CLEARANCE`, and `finish --only furnish` skipped `bath` over `W_GRID_SNAPPED`. |
| Lens 2 | DSL Expressiveness & Footgun Rate | **Amber** | `walls from rooms`, `between`, `against <room>.<edge>`, `anchor ... flush`, `facing`, and `let` avoided manual wall math, **but** `grid 100` silently snapped `d_bath` `width 850` → `900`, `at (x,y)` vs. `against` offset semantics still mixed top-left vs. center coordinates, and `uses` only accepts one role (`uses living` triggers `A_FURNITURE_USE_MISMATCH` in studio flats). |
| Lens 2 | Surface Ergonomics (CLI vs. MCP) | *Preliminary / Deferred to S4* | S1 relied heavily on CLI-only features unavailable on hosted `archlang_archlang` MCP (`validate --stage`, `describe --select`, `preview --review`, offline PNG rasterization, and standalone `score --taste`); full parity bake-off runs in S4. |

### Key Footguns & Patterns Worth Stealing
- **Silent `grid 100` width snapping:** Writing `door id=d_bath ... width 850` under `grid 100` silently compiled as `width: 900` in `describe --json` with no warning, and `finish --only furnish` skipped furnishing the bathroom because `basin` would trigger `W_GRID_SNAPPED`.
- **Single-use `uses` vs. open-plan studio flats:** `room ... uses living` cannot express a combined living/kitchen/sleeping studio space, causing `score --taste` (`R6`) to flag `fridge`, `kitchen_sink`, `stove`, and `bed` with `A_FURNITURE_USE_MISMATCH` (`4/7` wrong use).
- **`repair` scope boundary:** `archlang repair` resolves wall/doorway/swing geometry collisions, not `W_FURN_CLEARANCE` front-clearance shortfalls (`changed: false`, `unresolved: []`).
- **Visual inspection remains mandatory:** Strict lint + residential lint + `review.png` all passed while the bed slightly overlapped the east window and the coffee table sat off-center relative to the sofa.
- **Patterns worth stealing:**
  1. `validate --stage <stage>` (`at_stage.clean` + `held_back` count) keeps incremental authoring noise-free without hiding how many downstream checks remain.
  2. `walls from rooms` + `between <A> and <B>` + `anchor ... flush` eliminates manual wall-thickness arithmetic while keeping `area_m2` (centreline), `net_area_m2` (clear), and `gross_internal_area_m2` cleanly distinguished.
  3. `intent.json` (`validate --intent --feedback`) separating **gating** brief facts (`rooms`, `grossInternalAreaM2`, `windows`) from **advisory** taste/topology scores (`score --taste`) prevents over-optimizing subjective scores at the expense of the brief.
