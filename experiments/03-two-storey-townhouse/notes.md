# Scenario S3 — Complex Stress Test: Two-Storey Terraced House (90 m²)

## Brief / Prompt

Scenario S3 specification from [docs/rubric.md](../../docs/rubric.md) and [Complex stress test: 2-storey terraced house multi-level layout](https://github.com/domesticmouse/archlang-exploration/issues/7):

> Compact 2-storey, 2-bedroom terraced house (~85–95 m²) exercising `level` blocks, a shared turning `stair` shaft with `keep stacked`, structural `axes`, `component` + `place ... mirror`, `site` orientation, varied door/window kinds (`glazed_sliding`, `casement`, `pocket`), `outdoor` patio, `zone`s, `suggest`, and `describe --facts stairs,clearances,quantities` — evaluated against `validate --strict` + `residential-basic` (hard gate) and `accessibility-advisory` / `uk-residential-advisory` (benchmarks).

### Home Checklist Assumptions (Step 3 of `archlang-brief-to-plan`)
1. **Entrance coats / shoes**: Drawn — added `shoe_cabinet` (`hall_coats`, 800×300 mm) on `hall.right` between `d_kitchen` and `d_wc`, clear of the front door swing and stair foot landing.
2. **Wardrobes**: Drawn — built `wardrobe` (`1400×600 mm`) into `component sleep_bay(bed_w)` so both `suite1` (`Bedroom 1`) and mirrored `suite2` (`Bedroom 2`) include clothes storage.
3. **Laundry**: Drawn — added `washer` (`k_washer`, 600×600 mm) along `kitchen.right` beside the south kitchen run (standard UK terraced house placement).
4. **General storage**: Drawn — added a dedicated `Storage` room (`store`, `uses storage`, `3.92 m²` centreline / `3.31 m²` net) on Level 1 off the landing.
5. **Bathrooms**: 2 sanitary rooms — Ground `Cloakroom WC` (`wc`, `3.9 m²` centreline / `3.43 m²` net) with `wc` + `basin`, and First Floor `Family Bathroom` (`bath`, `6.16 m²` centreline / `5.57 m²` net) stacked vertically above `wc` with `bathtub` + `wc` + `basin`.

---

## Iterations & Tool Calls

- **Commands / tool calls to first clean compile (`0 E_*`):**
  - **Stage 1 (`rooms`)**: 1 (`validate --stage rooms --json` → `ok: true`, `at_stage.clean: true`, `held_back: 31`, 4/4 `keeps` holding).
  - **Stage 2 (`walls`)**: 1 (`validate --stage walls --json` → `ok: true`, `at_stage.clean: true`, `held_back: 18`).
  - **Stage 3 (`openings`)**: 1 `lint` + 1 `suggest` probe (with `d_bed2` and `w_bed2` intentionally omitted to test multi-storey `suggest`), then 1 edit adding `d_bed2`/`w_bed2` + 1 `validate --stage openings --json` → `ok: true`, `at_stage.clean: true`, `held_back: 3`.
  - **Stage 4 (`fixtures`)**: 1 `finish --only furnish --dry-run` probe (on empty Stage 3 plan), authored fixtures + `component sleep_bay` + `place ... mirror x`, 1 `validate --stage fixtures --json` (`ok: true`, `0 E_*`, `2` warnings: `W_FIXTURE_BACK_TO_ROOM ×2` on `nightstand`), 1 `fix --dry-run`, 1 `fix --json`, 1 `validate --stage fixtures --json` → `ok: true`, `at_stage.clean: true`, `0` warnings.
  - *Cumulative authoring calls to clean compile (all rooms/openings/fixtures):* **6 validation calls** across Stages 1–4 (`fix` applied 1 automatic edit).
- **Commands / tool calls to clean finish (`0 unresolved W_*`):**
  - 1 `finish --dry-run --json` + 1 `finish --json` → `0 W_*` (`validate --strict` and `lint --profile residential-basic --strict` both passed on first run).
- **Total loop breakdown:**
  1. Stage 1 `rooms`: `validate --stage rooms --json` → clean (`held_back: 31`).
  2. Stage 2 `walls`: `validate --stage walls --json` → clean (`held_back: 18`).
  3. Stage 3 `openings`: omitted `d_bed2` & `w_bed2` → `lint` + `suggest` → restored `d_bed2` & `w_bed2` → `validate --stage openings --json` clean (`held_back: 3`).
  4. Stage 4 `fixtures`: `finish --only furnish --dry-run` probe → authored fixtures + `sleep_bay` → `validate --stage fixtures` (`W_FIXTURE_BACK_TO_ROOM ×2`) → `fix --dry-run` → `fix` → `validate --stage fixtures` clean (`0` warnings).
  5. Stage 5 `finish` & verification: `finish --dry-run` → `finish` → `validate --strict` → `lint --profile residential-basic --strict` → `validate --intent --feedback` → `score --brief` → `describe --facts stairs,clearances,quantities` → `compile` (SVG/TXT) → `preview` + `preview --review` (L0 & L1) → `link`.
  6. Post-clean benchmark & taste pass (run once, no iteration): `uk-residential-advisory` (lint + taste), `accessibility-advisory` (lint), `generic` (taste).

---

## Context & Self-Docs Loaded

| Artifact / Command | Purpose | Bytes |
| --- | --- | --- |
| `archlang spec` | Re-checked `level`, `stair`, `void`, `outdoor`, `axes`, `component`/`place`, `zone`, `site`, `keep stacked` syntax | 30,301 |
| `archlang describe/suggest/preview/link/score --help` | Multi-storey `--level`, `--zone`, `--facts`, and `--review --level` flags | ~25 KB across calls |
| `archlang explain W_STAIR_* E_STAIR_PIECES E_VOID_RAIL W_POCKET_RUN W_ROOM_NOT_EQUATOR_FACING` | Verified stair/void/pocket/orientation rule thresholds before authoring | ~12 KB across calls |
| `archlang lint --rules --profile uk-residential-advisory --json` | Verified UK stair pitch/rise/going, WC side clearance, hob landing, and bedroom area thresholds | ~18 KB |
| `read_resource archlang://intent-schema` | Verified multi-storey `rooms`, `grossInternalAreaM2`, and `windows.facing: "equator_side"` semantics | ~15 KB |

---

## Diagnostics & Auto-Fix Outcomes

- **Errors/warnings encountered during authoring (`E_*`, `W_*`):**
  - *(Intentional Stage 3 `suggest` probe)* `W_ROOM_DISCONNECTED ×1` and `W_BEDROOM_NO_WINDOW ×1` on `bed2` (Level 1).
  - `W_FIXTURE_BACK_TO_ROOM ×2` (Stage 4): `nightstand` (`450×450`, authored without `rotate`) inside `component sleep_bay` had its back facing into the room in both `suite1` (wall on left) and mirrored `suite2` (wall on right).
- **`fix` / `suggest` / `finish` outcomes:**
  - **`archlang fix` (Stage 4):** Resolved **both** `W_FIXTURE_BACK_TO_ROOM` instances in `1` pass by inserting `rotate 270` directly on the single `furniture id=nightstand` statement inside `component sleep_bay`, proving `fix` works cleanly across parameterized `component` + `place ... mirror x` instantiations.
  - **`archlang suggest` (Stage 3 probe):** Correctly identified both missing openings on Level 1 (`level: 1`, `insertAt: 2990`), understood vertical reachability via `main_stair` (`landing` reaches entrance), and offered two valid door candidates (`landing|bed2` and `bed1|bed2`). **Caveat:** `suggest` emitted raw `door at (4600, 4000) width 900` (without `between` or `wall`) and `window on exterior at 42.857% width 1200` (referencing the derived `exterior` ring rather than `on bed2.bottom`).
  - **`archlang finish --only furnish --dry-run` (Stage 3 probe):** Furnished `wc`, `living`, `bath`, `bed1`, `bed2` across both `level 0` and `level 1`, skipped `hall`, `landing` (`uses hall`), and `store` (`uses storage`) with `scope: "outside-table"`, and left `kitchen` empty in `unresolved[]` because `walls from rooms` does not assign individual wall `id=`s for `against wall` and no default placement cleared `d_kitchen` + walls.
  - **`archlang finish` (Stage 5):** Cleanly added `paper A3 portrait`, `scale 1:50` (fitted `6200×10800 mm` including `patio`), `dims auto all`, `schedule rooms`, `legend`, and `title { project "Two-Storey Terraced…" }` (auto-truncated to fit title row), leaving only `landing` and `store` in `unresolved[]` (`scope: "outside-table"`).
- **No oscillation or false advice observed** in `fix` or `finish`.

---

## Profile & Intent Results

### Hard Gates & Intent Contract
- `validate --strict`: **PASS** (`ok: true`, exit `0`, 0 errors, 0 warnings; all 4 `keep` invariants hold: `min clear living 3600` → `3850 mm`, `min clear bed1 2750` → `3050 mm`, `min clear bed2 2150` → `2650 mm`, `stacked main_stair on levels 0 1` → `residual_mm: 0`).
- `lint --profile residential-basic --strict` *(hard gate)*: **PASS** (`ok: true`, exit `0`, 0 warnings; `doors` reported `coverage.status: "partial"`, skipping `levels: [1]` with `reason: "no-entrance"`).
- `validate --intent intent.json --feedback`: **PASS** (`ok: true`, exit `0`, `satisfied: 12/12`, `grossInternalAreaM2` over 2 storeys = **`90.48 m²`**, `residual: 0`, `violations: []`).
- `score --brief intent.json`: `ok: true`, `score: 1` (`12/12`; `rooms: 1`, `labels: 1`, `area: 1`, `adjacency: 1`).

### Measured Room Areas, Stairs, Clearances & Quantities (`describe --facts stairs,clearances,quantities`)
- **Building totals:**
  - `gross_internal_area_all_levels_m2`: **90.48 m²** (`45.24 m²` per storey)
  - `floor_area_all_levels_m2` (centreline): **96.00 m²** (`48.00 m²` per storey)
  - `net_floor_area_m2` (wall-band deducted): **44.03 m²** (L0) + **43.39 m²** (L1) = **87.42 m²**
  - `outdoor_area_m2` (`patio`): **15.60 m²** (`6000 × 2600 mm`)
- **Level 0 — Ground Floor (`height 2700`, `elevation 0`):**
  - `hall` ("Entrance Hall", `uses hall`): `area_m2` **13.6 m²**, `net_area_m2` **12.51 m²**
  - `wc` ("Cloakroom WC", `uses wc`): `area_m2` **3.9 m²**, `net_area_m2` **3.43 m²**
  - `kitchen` ("Kitchen", `uses kitchen`): `area_m2` **6.5 m²**, `net_area_m2` **5.76 m²**
  - `living` ("Living / Dining", `uses living`): `area_m2` **24.0 m²**, `net_area_m2` **22.33 m²**
- **Level 1 — First Floor (`height 2700`, `elevation 2700`):**
  - `landing` ("Landing", `uses hall`, L-shaped `polygon`): `area_m2` **13.92 m²**, `net_area_m2` **12.57 m²**
  - `bath` ("Family Bathroom", `uses bath`): `area_m2` **6.16 m²**, `net_area_m2` **5.57 m²**
  - `store` ("Storage", `uses storage`): `area_m2` **3.92 m²**, `net_area_m2` **3.31 m²**
  - `bed1` ("Bedroom 1", `uses bedroom`): `area_m2` **12.8 m²**, `net_area_m2` **11.74 m²**
  - `bed2` ("Bedroom 2", `uses bedroom`): `area_m2` **11.2 m²**, `net_area_m2` **10.2 m²**
- **`stairs` & `vertical`:**
  - `vertical.connections`: `main_stair` joins Level 0 (`hall`, `dir up`) ↔ Level 1 (`landing`, `dir down`); `reachable_levels: [0, 1]`.
  - Turning U-stair (`width_mm: 900`, `run_mm: 3400`, `min_run_mm: 2420`): 2 flights × (6 treads, 7 risers) + 1 turning landing (0 risers) → **12 treads**, **14 risers**, **`riser_mm: 192.857`** on `height 2700`.
- **`clearances`:**
  - `wc_pan` (`wc`) and `bath_wc` (`bath`) both hold `400 mm` side clearance on both sides (`need_mm: 400`); all 9 doorways keep `300 mm` approach (`blocked_by: null`); `main_stair` landings clear `900 mm` at foot, turn, and head (`by: null`).
- **`quantities`:**
  - **Level 0**: exterior `28,000 mm` cl / `55,600 mm` face (`150.12 m²`), partition `12,600 mm` cl / `24,000 mm` face (`64.80 m²`), `5` doors (`glazed_sliding` 2400 ×1, `hinged` 800/850/900 ×4), `2` windows (`1400`, `1500`).
  - **Level 1**: exterior `28,000 mm` cl / `55,400 mm` face (`149.58 m²`), partition `19,200 mm` cl / `36,800 mm` face (`99.36 m²`), `4` doors (`pocket` 800 ×1, `hinged` 800/850 ×3), `3` windows (`1000`, `1400`, `1600`).

### Standard Benchmarks & Taste Scores
- `lint --profile uk-residential-advisory` *(benchmark)*: **0 warnings** (`ok: true`). Note `coverage` marked `rooms` as `partial` on Level 1 (`no-dwelling` + `non-rectangular-room` for L-shaped `landing`) and `doors` as `partial` (`no-entrance` on Level 1).
- `lint --profile accessibility-advisory` *(benchmark)*: **13 warnings in 4 codes**:
  - `W_PATH_TOO_NARROW ×7` (all `800`/`850`/`900 mm` doors and `900 mm` stair run below the `900 mm` continuous wheelchair clear-width requirement)
  - `W_DOOR_CLEARANCE ×3` (`d_front`, `d_living` at `900 mm` and `d_bed1` at `850 mm` below the `960 mm` accessibility threshold)
  - `W_ROOM_TOO_SMALL ×2` (`Cloakroom WC` `3.9 m²` and `Storage` `3.92 m²` under `5 m²`)
  - `W_SWING_OBSTRUCTED ×1` (`d_living` `1000 mm` from `living_sofa` vs. `1050 mm` accessibility swing radius)
- `score --taste generic` & `score --taste uk-residential-advisory` *(run once after lint clean; not iterated on)*:
  - Both scored **0.8625** (`uncapped: 0.8625`, `capped: false`, `coverage.weight`: **12/14** assessable; `R3`/`R15` skipped as `too-few-items` and `R3`/`R14`/`R15` skipped on `upper-storey`; subscores `circulation: 1`, `zoning: 0.5`, `light: 1`, `geometry: 0.8125`, `furnishing: 1`, `facade: null`).
  - **Advice codes emitted (`A_*`):**
    1. `A_KITCHEN_APART` (`R11`, `score: 0`): `"Kitchen"` opens onto `"Entrance Hall"` rather than directly into `"Living / Dining"`.
    2. `A_AXES_SCATTERED` (`R17`, `score: 0.25`): Level 1 edges fall on `4 + 5` axes over 4 rooms (`2.25` distinct axes/room vs. `1.5` target).

---

## Visual Inspection & Human Sign-Off

- **Playground link:** [Open in ArchLang Playground](https://playground.archlang.uk/#z=zVjbbuM2EH3frxh4gSBBt1tJiZK4wD7spdsA3aKXBNhHg5Zom40sChIVObsI0K_pB_QT-in9ks4MSUmWFGcL9KEPpi4kD4fDMzNHLjKRw-ym0V9fG13Ke7iRZSkSmcKVrisJx_MAtn_9eTKDz88A6lyZCrZbvF2XKoU4wLtcl2YDdYG3lTISPkNlSimN64CN3Kqq2MhSujcPOLIQhSzh9SkU-KoUytDsRGQSwm8ZNVXbCkRtNIgs486NTGvsL7XeVvgik2uZp3gjdrLCRXcgDAQvIDoLsD3l9uycWmwCgHvfH9O76JL7A2ovqf_hGWMauPnp5vWHxUd4xfP2Xl7hSxpMQxO9LXQucwNVJmWxWIr746VMF80JewpgVZforRp3rdJXjSjTUi8ltDdozDGuHZyg0z7hrtGU3TmvN5iaq_XGVEbkKfRu3fQQrXEIZ3Gwwx_6xwg8hehiAgsNBPr52XHsZ0fkgx3wDvYhnGPuZAYBzL4vdY3Lv8-0Lmd4tGQRDQzcrj-hT6CS5Z1K5GJtB_tJb1WZ1JkwSudwBNd20MxNBD5YMnKDBz50Dx3njk4LMrFES2bf5ciaPJFwhaNngFStYGOZ0sdqEkaybKCT99tFV-_CuMN7m2lxy7M-vnVwTcJgD92-UnG_yNSdytcweyfuaRM6USIb7-FWGeRr3lt8b-Wot_IPdqhb1E0cwLlFnVPOukP3ZN1B3zkf7PBv4J3K8cZBWxC3J7406LAKViUuwlEFcmdkqXRJdMAQLY3iwwot5TEIjVAlGbQVKl_YpxR_dQGNSjG05y0RkHkZk4OMRk8j28LW7Dl5_8KxHdmFjPb7s0NbXoZzpPU8DiYwo-AAqNuhrk2KTCWTCyIe2NY58jKccCQdkHfkr1KU8DNNmVk8D5Yu0GsY--gcYt1LowsCjS4wANmf6JvS9JxSNbRBlWM-a2nagXm6LKVppLSYQGHe4xGF-hj7Mt7D7tOng8coGCHbyJi093LfXhcHHZxj4wiyYyknhKf80ONjh23PZ52JT5iJqkwxL9DLdvDLpTYGUXGJ0_nUEpT8gaZhnWCm6AItDF7Glu8qT3XDeaF1eSIquZX2KN07Pk2LR2kZNriyxBS4MiMUt-U-yMjS8HTKUk4-PWSGfs7prMHUUmE1Fms5TuHk7UWiBdbhaqPlIhFLlWOFEmsMycpYOrq9r1YV9kQhcYRIjge7I2OUPTS_pstAUNY5HFcYMhv4CqRAME4QLyDJKA70ytVv54AjaCSOobM7Gdt5ixGiUtydu3j7vI-df5yNfGxk4rktg2Rin8sD6Erlt77fPhyGpyzRueBp_ATrFWZC8Ncn0C88-tmXWW_0nQTbHkaOon_nl0ZUqLPAXYbYe6wID0E7Yvi63auNE9ImwaDNOZ-49ZqEI8gvdNb3zoVdyOWUIdBS4GGCbXtoe4bHLVzMksDBOZNd6TtypW-8ig3PhbkDc7cgPdsu5AKXorG1_dIvFpKXSF6pvJ-4JqHFEmVqghBSugeqNyw4406CxFSuguBLECu9EsANFz7WE3GwV_hYv61EQpvvtngAOmX_gL30zKS8iuinLTrvfL5nJ6PdouqFLb602cFlwlOrYXuiMYTZe1Wifw9rxrrAD4KFU44oYZwkOII3wmzGAstLhkJn92vMuk4sHkdebLk70vn4cB6MHqyK6vSU104W-HFJuUR72FPRvq6L6BQuO-3wXmxVds_m01QHSLMHgJTqre_t58reJ0Ef8drWBIfUrxA9jcpfI6xQr_3dLzWWHVlWYy-i3A8nVOVpNFDbb2TKU0K_C_s8Rossh6JgH5B2MQkYTQD-1-IUa1X-_5On1N5p_IZmBqCtjXSfPVNLROf0ZSdUBpRZOUVxUhyqUiZnoZNbTF5en7XmYyr35I297qMXNuX1tF-nnwbwlqpTwC2JJ5XfQFHy4KHlRMVJkx1HWdo9pX9p8Bg4egw4etziEW40En_szL70Y2f2xGNwWDzyzvbm4wuvABzE-ZMQ0RAiGkB0ErZHmecwyE8TfxZgz8LUS94WXX2h7Djjy2TQlsmLrsa3qW6MimKhpxcYb1-cxBOa4QDelG4Yo555HRwHrXJgUOeRH1VZIjFT8NnpulZGVtxbZCKRvb96Qi7kAtMwjbFJNLRZDyN3ekrQn2IzZTxv52AtpeVhN1lemSv0eflIZ8Qy31de7kc6Yx5IoZcO6fOEinIFAVCcYArN6A-7otS_ycRM_hH49-9_zBD14dk_&edit)
- **Rendered previews inspected:**
  - [plan.L0.svg](plan.L0.svg) (52,821 B) & [plan.L1.svg](plan.L1.svg) (47,984 B)
  - [preview.L0.png](preview.L0.png) (209,500 B, A3 portrait 1:50) & [preview.L1.png](preview.L1.png) (216,740 B, A3 portrait 1:50)
  - [review.L0.png](review.L0.png) (0 rings / 0 close-ups) & [review.L1.png](review.L1.png) (0 rings / 0 close-ups)
  - [plan.L0.txt](plan.L0.txt) (2.7 KB) & [plan.L1.txt](plan.L1.txt) (4.7 KB)
- **Agent visual findings:**
  - **Level 0 (`preview.L0.png` & `review.L0.png`):** Crisp A3 portrait 1:50 sheet. Structural `axes` (`1..5` and `A..E`), `Rear Patio` paving hatch (`15.6 m²`), `glazed_sliding` patio door, `casement` windows, turning U-stair (`UP` arrow), kitchen run, WC, lounge, dining set, and `ROOM SCHEDULE` grouped by `Ground Circulation & Service` + `Day & Social` all render cleanly with zero fixture/swing collisions. `review.L0.png` marks `d_front` as `MAIN ENTRANCE` and `d_patio` as `ENTRANCE`, connecting all 4 ground rooms.
  - **Level 1 (`preview.L1.png` & `review.L1.png`):** Turning stair (`DN`) aligns directly over Level 0 under `stairwell` void with 3-sided balustrade (open at south arrival), `d_bath` pocket door slides cleanly into the east partition, and `place sleep_bay(...) ... mirror x` accurately mirrors the `wardrobe`, `nightstand` (including knob orientation), and `bed` (`1500 mm` double vs. `1000 mm` single) between `Bedroom 1` and `Bedroom 2`. `ROOM SCHEDULE` groups `Landing & Bath` and `Sleeping Quarters` cleanly (ignoring the empty auto-zones created for `suite1`/`suite2`).
  - **Minor drafting blemishes observed:** (1) `axes` line `C` (`y = 2800`) and `D` (`y = 2500`) are only `300 mm` apart, squeezing the `300` interval label on the left axis chain; (2) `dims auto all` places the `100` wall thickness callout directly beneath `"Entrance Hall 13.6 m²"`; (3) `"Family Bathroom 6.2 m²"` label slightly touches the nose of `bath_wc`; and (4) `finish` truncated the title block project string to `"Two-Storey Terraced…"`.
- **Human sign-off:** Approved ("Lgtm") on 2026-12-07.

---

## Per-Dimension Ratings & Key Footguns *(S3 Scope)*

| Lens | Dimension | Rating (R/A/G) | Evidence / Justification |
| --- | --- | --- | --- |
| Lens 1 | Brief Fidelity | **Green** | `validate --intent` 12/12 (`score: 1.0`), `grossInternalAreaM2` = `90.48 m²` across 2 storeys (within 85–95 m²), turning `main_stair` connects Ground ↔ First (`reachable_levels: [0, 1]`), south windows + patio + storage + 2 bedrooms + 2 wet rooms all verified. |
| Lens 1 | Architectural & Visual Quality | **Green** | Both `preview.L0.png` and `preview.L1.png` pass `validate --strict`, `residential-basic`, and `uk-residential-advisory` with 0 warnings; turning stair/void, mirrored `sleep_bay` furniture, `glazed_sliding`/`pocket`/`casement` symbols, `axes`, and grouped `schedule rooms` render crisply with zero overlaps (only minor axis-`300`/label grazing blemishes). |
| Lens 1 | Edit Safety & Constraint Preservation | **Green** | `keep stacked main_stair on levels 0 1` (`residual_mm: 0`) and all 3 `keep min clear` constraints held across Stages 1–5; `archlang fix` updated `component sleep_bay` cleanly without drifting any other element. |
| Lens 1 | Export Usability | *Preliminary / Deferred to S4* | Per-level `plan.L0/L1.svg`, `plan.L0/L1.txt`, `preview.L0/L1.png`, `review.L0/L1.png`, and playground `link` (1,683 compressed bytes) all worked seamlessly; `pdf`/`dxf`/`takeoff` evaluated in S4. |
| Lens 2 | Context & Discovery Economy | **Green** | `spec` + targeted `explain` + `--stage` + `--facts` + `--level 1` kept payloads compact on a 2-storey 9-room model without loading the 185 KB bundle. |
| Lens 2 | Feedback-Loop & Auto-Fix Reliability | **Amber** | `fix` cleanly fixed `W_FIXTURE_BACK_TO_ROOM` inside a parameterized `component` across mirrored instances, and `finish` cleanly laid out both storeys, **but** `suggest` emitted raw `at (x,y)` and `on exterior` rather than `between`/`bed2.bottom`, `finish --only furnish` left `kitchen` empty without named walls, and `lint` skipped `doors` checks on Level 1 (`no-entrance`). |
| Lens 2 | DSL Expressiveness & Footgun Rate | **Amber** | `level`, `walls from rooms`, `from bath.left` polygon-edge disambiguation, `component`/`place ... mirror x`, `keep stacked`, `axes`, `zone`, and `site` composed remarkably well, **but** `describe --zone` fails on upper-level zones unless `--level <n>` is passed, `place ... as <name>` pollutes `describe().zones` with empty 0-room zones, and `E_OPENING_HOST_AMBIGUOUS` trips if `from start` is used when an L-shaped polygon shares two edges with a neighbor. |
| Lens 2 | Surface Ergonomics (CLI vs. MCP) | *Preliminary / Deferred to S4* | Multi-storey rendering relied heavily on CLI-only `--level <n>`, `--facts stairs,clearances,quantities`, `--stage`, and `--review --level <n>`; full CLI-vs-MCP bake-off runs in S4. |

### Key Footguns & Patterns Worth Stealing
- **`describe --zone <path>` defaults to Level 0:** Querying a Level 1 zone (`--zone sleeping`) exits `3` (`unknown zone`) unless `--level 1` is also supplied — a subtle multi-storey CLI trap.
- **`place ... as <name>` injects empty `zones[]` entries:** Instantiating `sleep_bay` as `suite1` and `suite2` added `room_count: 0, floor_area_m2: 0` zones in `describe --level 1` (though `schedule rooms` cleanly skipped them).
- **Multi-storey `lint` `doors` coverage gap:** On Level 1, `lint` marked the `doors` rule family `partial` (`skipped: no-entrance`) because Level 1 has no exterior door (only a stair shaft), even though `access` and `vertical` track cross-floor reachability.
- **`suggest` drops idiomatic room-hosted syntax:** `archlang suggest` emitted raw `door at (4600, 4000)` and `window on exterior at 42.857%` instead of `between landing and bed2` / `on bed2.bottom`.
- **Patterns worth stealing:**
  1. `place <component>(args) as <name> at (x,y) mirror x` performs true physical mirroring (including fixture backs/knobs and door swings) while `archlang fix` patches the shared `component` definition once to fix all instances.
  2. `between A and B at <mm> from <room>.<edge>` cleanly disambiguates L-shaped polygons that share multiple edges with an adjacent room.
  3. `describe --facts stairs,clearances,quantities` surfaces computed risers (`192.857 mm`), landing clearances, WC side clearances, wall face areas, and opening counts in one queryable JSON payload.
