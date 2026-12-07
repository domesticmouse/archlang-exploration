# Scenario S2 — Targeted In-Place Edits (35 m² Studio Flat)

## Brief / Prompt

Starting from the finished S1 studio flat plan (`experiments/01-studio-flat/plan.arch`, snapshotted verbatim as `00-baseline.arch`), execute three targeted in-place edits under [docs/rubric.md](../../docs/rubric.md) Scenario S2:

1. **Edit 1 (`01-parametric-resize.arch`) — Parametric resize:** Shrink `bath` depth by 400 mm (`let BATH_H = 2600` → `2200`) and grow `hall` correspondingly (`HALL_H = TOTAL_H - BATH_H`: `2600` → `3000`), verifying via `impact --set` / `impact --against` + `--lock` that `studio`, exterior footprint (`35.00 m²` GIA), and all 16 untouched elements remain fixed.
2. **Edit 2 (`02-structural-and-door.arch`) — Structural alcove + pocket/sliding doors:** Swap hinged `d_studio` to `pocket` (`slide right open 0.5`), add a 1200×1100 mm structural storage alcove (`w_alcove`, `d_storage sliding`, `store_shelves bookshelf`) in the NE corner of `studio`, and adjust `w_studio_e` clear of `w_alcove` without breaking connectivity or `keep` invariants.
3. **Edit 3 (`03-constraint-violation.arch` + probes) — Intentional constraint violations:** Verify detection of broken `hard` `keep` invariants (`W_KEEP_VIOLATED`), violated `--lock` constraints (`E_LOCKED_ELEMENT_CHANGED`), and invalid/unnamed lock IDs (`E_LOCK_UNNAMED`).

---

## Iterations & Tool Calls

- **Commands / tool calls to first clean compile (`0 E_*`):**
  - **Edit 1 (`01-parametric-resize.arch`):** **1 pre-edit `impact --set --lock`** + **1 source edit** (`BATH_H = 2200`) → clean compile, `validate --strict` (0 warnings), `lint --profile residential-basic --strict` (0 warnings), and `impact --against --lock` (16/16 locked held) on the first try.
  - **Edit 2 (`02-structural-and-door.arch`):**
    - *Attempt 1 (carved `room id=storage` + L-shaped `room id=studio polygon`):* Failed `compile` / `validate --strict` / `impact` with `E_KEEP_MEASURE` because `keep min clear studio 3500` refuses `polygon` rooms.
    - *Attempt 2 (partition-wall alcove `w_alcove` inside rectangular `studio` + `store_shelves` at `(6600, 250)`):* Hit 3 warnings (`W_FIXTURE_WRONG_ROOM`, `W_FURNITURE_WALL_COLLISION`, `W_ANNOTATION_OVERLAP`) due to `at (6600, 250)` placing the bookshelf center on the wall face.
    - *Attempt 3 (switched `store_shelves` to `in studio anchor top-right flush size 900x300`):* Clean compile, `validate --strict` (0 warnings), `lint --profile residential-basic --strict` (0 warnings), `validate --intent` (`6/6`), and `impact --against --lock` (20/20 locked held).
    - *Cumulative Edit 2:* **3 authoring iterations** to clean compile & zero warnings (`0 E_*`, `0 W_*`).
- **Commands / tool calls to clean finish (`0 unresolved W_*`):**
  - **0** additional `finish` edits needed (`finish --dry-run` returned `changed: false`, `fits: true` on A3 landscape 1:50).
- **Edit 3 violation probes:**
  - *Probe 3a (`impact --set BATH_H=1800`):* Verified `keeps.broke` (`min clear bath 1800`) with locks intact (`lock.ok: true`, exit `0`).
  - *Probe 3b (`03-constraint-violation.arch`):* Initial attempt (`SERVICE_W = 3700`, `hall` width `2500`) hit `E_WALL_BETWEEN_NOT_ADJACENT` + `E_FURN_AGAINST`, causing `impact` to skip lock checking (`lock.checked: false`). Second attempt (`SERVICE_W = 3700`, `BATH_H = 1800` keeping `hall` width `SERVICE_W`) resolved without `E_*` errors so **both** `validate --strict` (`W_KEEP_VIOLATED` ×2, exit `2`) and `impact --against --lock` (`E_LOCKED_ELEMENT_CHANGED` ×3 + `keeps.broke` ×2, exit `2`) fired cleanly.
  - *Probe 3c (`impact --set BATH_H=2400 --lock room_1`):* Verified `E_LOCK_UNNAMED` refusal (exit `2`).
- **Total loop breakdown:**
  1. Baseline capture (`00-baseline.arch`): `validate --strict`, `describe --select rooms,totals,freedom`.
  2. Edit 1 (`01-parametric-resize.arch`): `impact --set BATH_H=2200 --lock ...` → edit → `compile`, `validate --strict`, `lint --profile residential-basic --strict`, `impact --against`, `describe`, `preview`, `preview --review`, `link` + PNG inspection.
  3. Edit 2 (`02-structural-and-door.arch`): Attempt 1 (`E_KEEP_MEASURE`) → Attempt 2 (`W_FIXTURE_WRONG_ROOM`/`W_FURNITURE_WALL_COLLISION`/`W_ANNOTATION_OVERLAP`) → Attempt 3 clean → `impact --against`, `compile` (SVG + TXT), `validate --strict`, `validate --intent`, `lint` (`residential-basic`, `accessibility-advisory`, `uk-residential-advisory`), `describe`, `finish --dry-run`, `score --taste` (`uk`, `generic`), `preview`, `preview --review`, `link` + PNG inspection.
  4. Edit 3 (`03-constraint-violation.arch`): Probe 3a (`impact --set BATH_H=1800`), Probe 3c (`--lock room_1`), Probe 3b (`03-constraint-violation.arch` `validate --strict` + `impact --against --lock`).

---

## Context & Self-Docs Loaded

| Artifact / Command | Purpose | Bytes |
| --- | --- | --- |
| `archlang impact --help` | Verify `--set`, `--against`, `--lock`, and exit codes | 3,217 |
| `archlang spec` (filtered excerpts via `grep`) | Check `door` (`pocket`/`sliding`), `furniture`, `wall`, and `keep` clauses | ~12,632 (matched excerpt) |
| S1 artifacts (`experiments/01-studio-flat/plan.arch`, `intent.json`, `notes.md`) | Baseline source, intent contract, and prior observations | ~7,400 |

---

## Diagnostics & Auto-Fix Outcomes

- **Errors/warnings encountered (`E_*`, `W_*`):**
  - `E_KEEP_MEASURE` (×2 probes, Edit 2 Attempt 1): Converting `studio` (or `hall`) to a `room ... polygon` broke `keep min clear studio 3500` (`"A polygon room has no clear span this keep can measure"`) and `keep equal width bath hall` (`"A polygon room has no width to compare"`).
  - `W_FIXTURE_WRONG_ROOM`, `W_FURNITURE_WALL_COLLISION`, `W_ANNOTATION_OVERLAP` (×1 each, Edit 2 Attempt 2): Raw `at (6600, 250)` overlapped the exterior wall and outer `1550` dimension figure; fixed cleanly by switching to `in studio anchor top-right flush size 900x300`.
  - `E_WALL_BETWEEN_NOT_ADJACENT` & `E_FURN_AGAINST` (Edit 3 Attempt 1): Deliberate mismatch between `bath` and `hall` widths unjoined `hall` from `studio` and left `bath.right` without a wall, causing `impact` to skip lock checking (`lock.checked: false`).
  - `W_KEEP_VIOLATED` (×2, Edit 3 final): `keep min clear studio 3500` (`measured_mm: 3350`, `residual_mm: -150`) and `keep min clear bath 1800` (`measured_mm: 1650`, `residual_mm: -150`).
  - `E_LOCKED_ELEMENT_CHANGED` (×3, Edit 3 final): Locked `studio` (`25.5 m² → 18.2 m²; left edge +1400 mm`), `d_front` (`moved 700 mm right`), and `w_studio_s` (`moved 700 mm right`), each reported with exact `before.span` and `after.span`.
  - `E_LOCK_UNNAMED` (×1, Probe 3c): `--lock room_1` refused with exact remediation hint.
  - *(Accessibility benchmark only, Edit 2)* `W_DOOR_CLEARANCE` (×1 on `d_storage` `width 800` vs. 850 mm) and `W_PATH_TOO_NARROW` (×2 on `d_front`/`d_bath`/`d_studio` at `width 900`).
- **`fix` / `repair` / `finish` outcomes:**
  - `finish --dry-run` on `02-structural-and-door.arch`: `ok: true`, `changed: false`, `fits: true` (A3 landscape 1:50 sheet remained valid with no reissue needed).
  - `fix` and `repair` were not required because targeted edits converged cleanly with 0 geometry collisions.

---

## Profile, Intent & `impact` Results

### Edit 1 — Parametric Resize (`BATH_H`: `2600` → `2200`)
- **`impact 00-baseline.arch --set BATH_H=2200 --lock ...` (pre-edit):** Exit `0`, `ok: true`, `lock.ok: true` (16/16 locked untouched), `diagnostics.broke: []`, `keeps.broke: []`.
- **`impact 01-parametric-resize.arch --against 00-baseline.arch --lock ...` (post-edit):** Exit `0`, `lock.ok: true` (16/16 locked untouched: `studio`, `w_studio_s`, `w_studio_e`, `d_front`, all 5 kitchenette units, `studio_wardrobe`, `studio_bed`, `studio_sofa`, `studio_table`, `bath_shower`, `bath_wc`, `bath_basin`).
  - `changed[]` (9): `bath` (`5.98 → 5.06 m²` / net `5.27 → 4.41 m²`), `hall` (`5.98 → 6.90 m²` / net `5.27 → 6.13 m²`), `d_bath` (-400 mm up), `d_studio` (-200 mm up), `hall_coats` (-400 mm up), `w_bath` (-200 mm up), and 3 derived partitions.
  - `keeps.held`: `min clear bath 1800` (`residual_mm: 350 → 250`), `equal width bath hall` (`0 → 0`), plus `min clear studio 3500` unchanged (`1250`).
- **`validate --strict` & `lint --profile residential-basic --strict`:** **PASS** (exit `0`, 0 warnings).
- **Totals:** `gross_internal_area_m2` = **35 m²** (`floor_area_m2` **37.44 m²**, `net_floor_area_m2` **34.29 m²**).

### Edit 2 — Structural Storage Alcove + Pocket & Sliding Doors
- **`impact 02-structural-and-door.arch --against 01-parametric-resize.arch --lock ...`:** Exit `0`, `lock.ok: true` (**20/20** locked elements untouched, including `bath`, `hall`, `studio`, `d_front`, `d_bath`, `w_bath`, `w_studio_s`, and all 13 pre-existing fixtures).
  - `changed[]` (5): `d_studio` (`changed` to `pocket`), `w_studio_e` (`moved 500 mm down`), plus added `w_alcove`, `d_storage`, `store_shelves`.
- **`validate --strict`:** **PASS** (exit `0`, 0 errors, 0 warnings; all 3 `keep`s hold — note `min clear studio 3500` reports `measured_mm: 4750, skipped_walls: 2, skipped: { not_spanning: 2 }` because `w_alcove` does not span `studio`).
- **`lint --profile residential-basic --strict`:** **PASS** (exit `0`, 0 warnings).
- **`validate --intent ../01-studio-flat/intent.json --feedback`:** **PASS** (`6/6` satisfied, `grossInternalAreaM2: 35 m²`, `residual: 0`).
- **`describe --select rooms,totals,input_graph,freedom`:**
  - `totals`: `rooms: 3`, `doors: 4`, `windows: 3`, `gross_internal_area_m2: 35`, `floor_area_m2: 37.44`, `net_floor_area_m2: 34.08` (`studio` net `23.75 → 23.54 m²` due to `w_alcove`).
  - `input_graph`: `hall` connects to both `bath` and `studio`; `d_storage` is interior to `studio` (`between: []`), preserving 3-room reachability from `d_front`.
- **Benchmarks (Edit 2):**
  - `lint --profile accessibility-advisory`: **3 warnings** (`W_DOOR_CLEARANCE` ×1 on `d_storage` `width 800` vs. 850 mm; `W_PATH_TOO_NARROW` ×2 on `d_front`/`d_bath`/`d_studio` `width 900` → 840 mm clear).
  - `lint --profile uk-residential-advisory`: **0 warnings** (`ok: true`).
  - `score --taste uk-residential-advisory` & `generic`: **0.7322** (uncapped, `8/14` weight; same 3 advisory codes as S1: `A_FURNITURE_USE_MISMATCH`, `A_COMMON_AREA_PERIPHERAL`, `A_DOOR_OFF_CORNER`).

### Edit 3 — Intentional Constraint Violations & Refused Locks
- **Probe 3a (`impact --set BATH_H=1800 --lock studio,d_front,w_studio_s`):** Exit **`0`**, `lock.ok: true`, `keeps.broke`: `min clear bath 1800` (`residual_mm: 250 → -150`), `diagnostics.broke`: `W_FIXTURE_WRONG_ROOM` + `W_FURNITURE_WALL_COLLISION` on `bath_basin`. *(Note: `impact` exits `0` when `keeps.broke` fails as long as `--lock` passes.)*
- **Probe 3b (`03-constraint-violation.arch`, `SERVICE_W = 3700`, `BATH_H = 1800`):**
  - `validate --strict`: Exit **`2`**, `W_KEEP_VIOLATED` on `min clear studio 3500` (`3350 mm`, `-150 mm`) and `min clear bath 1800` (`1650 mm`, `-150 mm`), plus 9 fixture/wall warnings.
  - `impact --against 02-structural-and-door.arch --lock studio,d_front,w_studio_s`: Exit **`2`**, `lock.checked: true`, `lock.ok: false`, **`E_LOCKED_ELEMENT_CHANGED` ×3** (`studio` `[492, 580]`, `d_front` `[631, 697]`, `w_studio_s` `[1062, 1110]`) + `keeps.broke` ×2.
- **Probe 3c (`impact --set BATH_H=2400 --lock room_1`):** Exit **`2`**, `lock.ok: false`, `lock.refused[0].code: "E_LOCK_UNNAMED"`.

---

## Visual Inspection & Human Sign-Off

- **Playground links:**
  - Edit 1 (`01-parametric-resize.arch`): [Open Edit 1 in ArchLang Playground](https://playground.archlang.uk/#z=lZbrbtNIFMe_9ymOirSiUss2NyggPoRVV0Uqi7Stlo_R2D5OZut4sjPj2gL1pXiEfTL-c0ucpKEgtZ7xXH7nfpxVJWo6Hk1o-f83urFNIRX9WQl7TF-PiJpaWkPLJaZzLQsanJ9jWittF9SsMF2JFWuajgiYwuR4wyLGimnwZuIOF3JpSDRWkagqv7ngosG-VmppsFDxnOviyM8s3X66nV7PPtM7ejX0wjaLV1icbBZvLv_-58Mfl_7scLRefj-9vfJHh5ujH6cf_vLnEv1sczseuZpeBwlJ1lkkOcWcqiSLd5mA3cLS8_NTOj8hI79wT40uya5ExhUdv8dpd_OYGsOG3OUeawF3EM6p1u_sw6JGEXZZWy3qnOkK9yJxETyaiCZET8v5wp6psoeN9ndr4yL0Wt7Lek6_003FvMI0giu_7ixvIcJQqSHBx4u4s6yl0gTvIvraSitV7RPDBVthB6oUM1ypLWHHKfkiU9YCAdflXANArSyg3GswTOtUkDUSJNqzgXgLMrYtcwARsoxSFLZQF5MtVHT2BhWdsweL609oFk45f8i6QMSAbCNyZpyVYZ7sDIzBhU_AR65w74oPl5M_eAWZ3tPGwq8JMtmDePsBcOOList09CLE4BmlxKNSdrbR7KqsbDRqGS8pj2dmoVrYGwdZR7_W-QI-s2p1FjQrq8bENIJTutdenX1amxP-xFzI2tigGhikytKgul46dzrEGAhnZxT3KCoTxm-75xYwKBSRzruBCQ914x7T-2BdLz7Sxiot5rwrzu3NciXQ4-AGnuUikzXYSarPXe_hJHSUhEJ6NwpCfdp6obF_3kmLJgeQZTQ9hSSKsXYeeT52ubX0ScJvE7gXd1Tu5vjJrsp3qCxZzJnikFTtSdj1OSbdy6DqOo93mHD1XVI7vBzmbvvgCXCuGl9VaTyMRT_5BX2tumcKzx8gf8UFrTALV_5hOAwdDQ9D-0lgYkul3w5lX2wGrdCFVhnTerIjvJ-A4SBJH4wfsynyM0bLxP_6XKrx0Kz2y3wACzsXji17wjeBhGZxQJAVGT7rOTRlji_uWzlGvb-gIbI-fjFhwv_T3KhSkH94zshxXNknzkXoR1SKXK6LLEreCso9QkFLLOUVC53cMAqtdWfTd8HYuv0Wf2lEFVus34yfKXz5IOc7rbT6l3P7-I-oh6OHo-8&edit)
  - Edit 2 (`02-structural-and-door.arch`): [Open Edit 2 in ArchLang Playground](https://playground.archlang.uk/#z=lVbbbtw2EH33VwxcoHCA2F3tJXFa5GFTuHAANwFio31cUBK1YlcrbkUqWsTwT_UT8mU9JIe72lucAPaK4pBnZs4cDrWqRE3nowktv_5H97bNlaY_KmHP6fGMqK2VNbRcYjhvVE7JYIBhrRtbUrvCcCVWsqHpiACTmwxvmMSzkpT8OnGLc7U0JFqrSVSVN5Yyb2FvtF4aTFRyLuv8zI8sPXx8mN7N_qa39HronW0nbzE52U7e33z66_3vN37tcLSZfjd9uPVLh9ulf07ff_DrIvrldjcvuZ3eBQ_R1yUjRW8PHz8FX0kvBD_pdiWOGcy6pEjlb1MBhoSli8FLGrwgo77IXsDrGGUlUlnR-TusdjvPqTXSkNvcwypBHGGd7rzlEIxjZ7Cb2jaiziTdYh8jloH7iGhCnRs1L-2lLnqwzNR6QwOD3qnPqp7TL3RfSbnCkIErP-8y7-DCUNHAg68sybWVjdINgS_opLHKKl0TE5VrWBBKPsOW2hIsLsirVFsLCFCXyRoA1Kkcwb0BhulcCKqGlDifLYjPIJW2kzIAEfRIsQo7UNeTHSgmewvF5Kx0tkCJDzDZfDTASuUysEp6hU2Dqwkz46C7magy_Vn2yLClyha1NMbRQo900RNoEJyXz7Fp1t7W2Jt62ktIN2IufXgubfjdhII0ktdwzdRskqhksZuDqnPoz2cRGJgZBxTGsWoBJbn2B-TIFtnbEmiCf3dOg26MBTERZHIA4qsJAPe88gFuonaK-oniMaJCrW3bSNddirZBD8NLPJUzU-oOZeOHqlkldVaCMKtXlyGyomoNHwrUdv3Gh3OI1mWEPzEXqjY2hAYM0kVhoJ5XjlAHMQaE45ndHYVKhfFm97sDyIoKkMl1xARD63EP03OwOf1esFz6fXfONsu0QG8HDXKWiVTVwI5e_UkMEmCno-gU3tej4NQfQu_0nhXGojKlrHxb2HPropEzb3VdTuuFGxcOK56qZ6owiqXmm2qhLK4ThG6dcw1xs7pcDS7G7lAuvSzlbzGVntLQ-bbLX-xHu0BnUjmy4kckp-dhv8oYrF8FcsKqQ0wUdxHDDi-ncXdZfwY4061vR_F5Ghbn7Qfitb6i_vcbkD9CQSdQdvTN8DgNOhqeBu2LwPCVRD-f0ju3n040eaNTSZvBnvO-5IdJ9J6Mn8uJ8VOJKwf_B3oO7fFQ0u5TYu3KsZNPuFNJNFKccGRFig-oDJFKyS_uW2OMDvOShlA9f3Eghe-L3OhCkP_xOCOH4xpNxLkOHZAKkanNIWPPO0VZoBS0xFRWSdFEGkahme8Zfd_ly8Kb5L-tqLipeyNf87gs4eeRVo3-R2b2-Ofq09nT2f8&edit)
- **Rendered previews inspected:**
  - Edit 1: [01-parametric.preview.png](01-parametric.preview.png), [01-parametric.review.png](01-parametric.review.png), [01-parametric.svg](01-parametric.svg)
  - Edit 2: [preview.png](preview.png), [review.png](review.png), [plan.svg](plan.svg), [plan.txt](plan.txt)
- **Agent visual findings:**
  - **Edit 1 (`01-parametric.preview.png`):** Cleanly shrinks `Bathroom` (`5.1 m²`) and expands `Entrance Hall` (`6.9 m²`) while leaving `Living / Sleeping` (`25.5 m²`) and all furniture/doors untouched. `bath_basin` remains cleanly inside `Bathroom` above the shifted partition and clear of `d_bath` swing.
  - **Edit 2 (`preview.png` & `review.png`):** `d_studio` renders cleanly as a pocket door sliding south into the `hall|studio` partition; `w_alcove` neatly frames the 1200×1100 mm NE storage alcove with `d_storage` sliding cleanly on its south wall and `store_shelves` flush along the top-right corner. `k_washer` clears `w_alcove` on the left, and `w_studio_e` sits cleanly between `w_alcove` and `studio_bed` with zero overlap.
- **Human sign-off:** Approved ("Edits lgtm") on 2026-12-07.

---

## Per-Dimension Ratings & Key Footguns *(S2 Scope)*

| Lens | Dimension | Rating (R/A/G) | Evidence / Justification |
| --- | --- | --- | --- |
| Lens 1 | Brief Fidelity | **Green** | `gross_internal_area_m2` held exact at `35 m²`, `validate --intent` stayed `6/6` (`score: 1.0`), and all requested parametric + structural/door edits landed cleanly. |
| Lens 1 | Architectural & Visual Quality | **Green** | Both `01-parametric.preview.png` and `preview.png` pass `validate --strict` and `residential-basic` with 0 warnings, crisp pocket/sliding door symbols, and clean clearance around the storage alcove and bed. |
| Lens 1 | Edit Safety & Constraint Preservation | **Amber** | `impact --set`/`--against` + `--lock` reliably guarded 16/16 (Edit 1) and 20/20 (Edit 2) locked elements and flagged `E_LOCKED_ELEMENT_CHANGED` + `E_LOCK_UNNAMED` + `W_KEEP_VIOLATED`, **but** `keep min clear` / `keep equal width` reject `room polygon` (`E_KEEP_MEASURE`), `impact` exits `0` when `keeps.broke` fails if locks hold, and multi-`let` edits can misattribute `why` blame. |
| Lens 1 | Export Usability | *Deferred to S4* | SVG, PNG, TXT, and playground `link` rendered cleanly for both Edit 1 and Edit 2; PDF/DXF/takeoff evaluated in S4. |
| Lens 2 | Context & Discovery Economy | **Green** | Only `archlang impact --help` (3,217 B) and targeted `spec` grep matches were needed to execute all 3 edit loops. |
| Lens 2 | Feedback-Loop & Auto-Fix Reliability | **Green** | Every error (`E_KEEP_MEASURE`, `E_WALL_BETWEEN_NOT_ADJACENT`, `E_FURN_AGAINST`, `E_LOCK_UNNAMED`, `W_KEEP_VIOLATED`) gave precise spans, residuals, and actionable remediation hints. |
| Lens 2 | DSL Expressiveness & Footgun Rate | **Amber** | `let` + `impact --set`/`--lock` + `pocket`/`sliding` doors worked ergonomically, **but** converting a room to a `polygon` immediately breaks room-level `keep`s (`E_KEEP_MEASURE`), and `against <room>.<edge>` offsets anchor from the room's start edge (so shrinking `bath` shifted `hall.top`, silently moving `hall_coats` 400 mm up without moving `bath_basin`). |
| Lens 2 | Surface Ergonomics (CLI vs. MCP) | *Deferred to S4* | S2 relied on CLI-only `impact --lock`, `--against`, and `preview --review`; full CLI-vs-MCP parity bake-off runs in S4. |

### Key Footguns & Patterns Worth Stealing
- **`keep` vs. `room polygon` (`E_KEEP_MEASURE`):** `keep min clear <room>` and `keep equal width <r1> <r2>` only support rectangular rooms; carving a corner room out of an existing room forces converting the parent to a `polygon`, which breaks existing `keep` invariants. Using an explicit interior partition `wall` (`w_alcove`) preserves rectangular room `keep`s, though `min clear` then skips non-spanning interior walls (`skipped_walls: 2`).
- **`impact` exit code asymmetry on `keeps.broke`:** `archlang impact` exits `2` on `--lock` violations (`E_LOCKED_ELEMENT_CHANGED`) or refused locks (`E_LOCK_UNNAMED`), **but exits `0`** when a `hard` `keep` breaks while locks hold (`Probe 3a`). CI/agent loops must run `validate --strict` (or inspect `keeps.broke`) rather than relying solely on `impact`'s exit code.
- **Multi-`let` `why` blame truncation:** When two `let` variables (`BATH_H` and `SERVICE_W`) changed together in `03-constraint-violation.arch`, `impact` traced `studio`'s horizontal resize (`left edge +1400 mm`) to `BATH_H` via `bath` rather than `SERVICE_W`.
- **`against` offset anchor asymmetry under resize:** `hall_coats` (`against hall.left offset 1300`) shifted 400 mm up when `BATH_H` shrank because `hall.top` moved up, whereas `bath_basin` (`against bath.right offset 1800`) stayed fixed because `bath.top` stayed at `y=0` — nearly hitting the new partition (`BATH_H = 1800` broke it).
- **Patterns worth stealing:**
  1. `impact --set NAME=value --lock <ids>` enables zero-write dry-run blast-radius checks before touching the file, returning exact dependency chains (`why`), `held[]`, `keeps`, and source spans.
  2. Refusing unauthored IDs with `E_LOCK_UNNAMED` prevents false confidence from locking unstable auto-generated IDs (`room_1`).
