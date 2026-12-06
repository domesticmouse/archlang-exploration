# ArchLang Evaluation Rubric & Scenario Ladder

Evaluation rubric, lint/taste baseline, 4-rung scenario ladder, and per-experiment evidence protocol for [Evaluate ArchLang for AI-assisted floor planning and agent-native DSL ergonomics](https://github.com/domesticmouse/archlang-exploration/issues/1) (settled in [Define the evaluation rubric and scenario ladder](https://github.com/domesticmouse/archlang-exploration/issues/4)).

---

## 1. Purpose & Verdict Model

The final report (`docs/evaluation.md`) is framed as a **practitioner adoption & agent-DSL design evaluation**, answering two questions with empirical artifacts under `experiments/`:

1. **Where is ArchLang ready to use for AI-assisted floor-plan authoring** (and where does it break down)?
2. **What agent-native DSL and tool-loop design patterns are worth stealing** (or avoiding)?

Each of the 8 rubric dimensions is rated **Red / Amber / Green**, backed by explicit **Hard Pass/Fail Gates** and observed experiment evidence (no numeric weights and no single binary go/no-go product gate).

---

## 2. Lens 1 — Practical AI-Assisted Floor-Plan Authoring

### Dimensions

1. **Brief Fidelity**
   - All requested rooms, approximate areas/footprint, adjacencies, connectivity (reachability graph), and key fixtures/windows match the written brief.
   - Verified via `describe`, `validate --intent`, and `score --brief`.
2. **Architectural & Visual Quality**
   - Rendered drawing is legible and free of label, dimension, and furniture collisions, with sensible door swings, circulation, and fixture scale.
   - Verified via `validate --strict` + `lint` **and** visual inspection of the rendered PNG (`preview --review`).
3. **Edit Safety & Constraint Preservation**
   - Targeted edits (`let`, `keep`, `impact --lock` / `--set`) modify only the intended scope without silently drifting locked elements or violating existing invariants.
4. **Export Usability**
   - Export formats (`svg`, `png`, `pdf`, `dxf`, `txt`, `json`, `takeoff`, playground `link`) compile cleanly and yield structurally and visually usable deliverables (scale, title block, schedules, layers).

### Hard Pass/Fail Gates (Lens 1)

Failing **any** hard gate caps the affected dimension at **Red**:

- Plan compiles with zero `E_*` errors.
- Every brief-required room/element is present and reachable in the access graph.
- No broken `hard` `keep` invariants or violated `--lock` constraints during edits.
- Rendered output is visually legible without overlapping geometry/text that the normal fix loop cannot resolve.

### Rating Scale (Lens 1)

- **Green**: Clears all hard gates with 0 unresolved `W_*` warnings and visually clean output via idiomatic ArchLang.
- **Amber**: Clears all hard gates, but requires non-obvious workarounds, manual coordinate overrides, or leaves minor visual/format blemishes.
- **Red**: Fails a hard gate or requires fighting the tool to produce an acceptable plan.

---

## 3. Lens 2 — Agent-Native DSL & Tool-Loop Ergonomics

### Dimensions

1. **Context & Discovery Economy**
   - Progressive disclosure effectiveness (`context --level starter`, `--section`, `explain <CODE>`, `describe --select`, `validate --stage`) and payload size per turn.
2. **Feedback-Loop & Auto-Fix Reliability**
   - Diagnostic precision (`E_*` / `W_*`, source spans, `validate --feedback`, `next` guidance), convergence reliability of `fix` / `repair` / `finish`, and iteration count to clean compile.
3. **DSL Expressiveness & Footgun Rate**
   - How well relational placement (`right-of`/`below`, `walls from rooms`, `strip`, room datums, `against`, `in ... anchor`, `let`/`keep`, `component`/`place`) avoids brittle raw-coordinate math, plus silent or surprising syntax gotchas.
4. **Surface Ergonomics (CLI vs. MCP)**
   - Practical friction across the local CLI (`@chanmeng666/archlang`) vs. hosted `archlang_archlang` MCP server (flag/`fix` parity, offline/sandbox usability, 64 KB/rate limits, `ui://archlang/viewer` vs. `preview --review`).

### Hard Pass/Fail Gates (Lens 2)

Failing **any** hard gate caps the affected dimension at **Red**:

- Required syntax and error fixes are discoverable from built-in self-docs (`spec` / `context` / `explain` / `complete`) without guessing or reading implementation source code.
- Diagnostics do not emit false or misleading fixes, and `fix` / `repair` / `finish` do not corrupt valid layout intent or oscillate across iterations.
- Standard layouts do not force abandoning relational sugar for manual raw-coordinate math across most elements.

### Rating Scale (Lens 2)

- **Green**: Agent converges cleanly in a few iterations with bounded context, accurate diagnostics, and idiomatic high-level constructs.
- **Amber**: Agent converges, but hits recurring friction (verbose payloads, partial auto-fixes, non-obvious syntax footguns, or noticeable CLI/MCP parity gaps).
- **Red**: Fails a hard gate or triggers repeated wasted loops or context blowups.

---

## 4. Lint & Taste Profile Baseline

- **Hard compliance gate (all residential scenarios)**: `validate --strict` + `lint --profile residential-basic`.
- **Standard benchmarks (all residential scenarios)**: `lint --profile accessibility-advisory` and `uk-residential-advisory` (both `lint --profile uk-residential-advisory` and `validate`/`score --taste uk-residential-advisory`), matching the metric *"studio flat"* / *"entrance hall"* brief in `README.md`.
- **One-time regional comparison**: Spot-check `us-residential-advisory` and `cn-residential-advisory` (lint + taste) during **S1** to observe multi-region behavior differences without over-constraining every scenario to satisfy all three regional codes simultaneously.

---

## 5. Four-Rung Scenario Ladder (`experiments/`)

1. **S1 — Baseline Studio Flat (`experiments/01-studio-flat/`)**
   - Author the 35 m² studio flat brief from `README.md` stage-by-stage through the recommended loop (`compile`, `fix`, `describe`, `validate --strict --intent`, `repair`, `finish`, `score --brief`, `preview --review`, `link`), plus the one-time `uk` / `us` / `cn` profile comparison.
2. **S2 — Targeted In-Place Edits (`experiments/02-studio-edits/`)**
   - Starting from S1's finished `.arch` plan, execute 3 edits:
     - **(a)** Parametric resize via `let` + `impact --set` / `--lock` proving untouched rooms and footprint remain fixed;
     - **(b)** Structural/fixture addition (e.g., storage alcove) + swapping a hinged door to `pocket`/`sliding` without breaking connectivity or `keep` invariants;
     - **(c)** An intentional constraint-violating edit verifying `hard` `keep` and `--lock` failure detection.
3. **S3 — Multi-Storey Architectural Stress Test (`experiments/03-two-storey-townhouse/`)**
   - Compact 2-storey, 2-bedroom terraced house (~85–95 m² so Q4 residential lint/taste profiles remain applicable) exercising `level`, a shared turning `stair` shaft + `keep stacked`, structural `axes`, `component` + `place ... mirror`, `site` orientation, varied door/window kinds (`glazed_sliding`, `casement`, `pocket`), `outdoor` patio, `zone`s, `suggest`, and `describe --facts stairs,clearances,quantities`.
4. **S4 — Export Fidelity Sweep & CLI-vs-MCP Bake-Off (`experiments/04-exports-and-surfaces/`)**
   - Full export sweep (`svg`, `png` / `preview --review`, `pdf` at standard scale on A4/A3, `dxf` layer/entity check, `txt` ASCII, `json`, `takeoff` CSV/MD, playground `link`) on S1 and S3 (including multi-storey per-level exports).
   - Controlled replay of an S1 brief-to-plan loop and one S2 edit exclusively through the hosted `archlang_archlang` MCP server to measure context bytes, tool-call counts, `ui://archlang/viewer` vs. `preview --review`, `fix`/flag parity, and hosted caps side-by-side with the local CLI.

---

## 6. Per-Experiment Artifact & Evidence Protocol

Each experiment directory `experiments/<nn>-<slug>/` must contain:

1. **Source files**: Final `.arch` source(s), plus explicit before/after snapshots for S2 edits.
2. **Rendered visual outputs**: `plan.svg` and `preview.png` / `review.png` (plus all exported formats in S4). Every prototype experiment requires **both** agent visual inspection of the rendered PNG **and** surfacing a PNG preview + playground `link` for human visual sign-off before closing the ticket.
3. **Scorecard (`notes.md`)**: Recorded using the template below.

### `notes.md` Scorecard Template

```markdown
# Scenario <S1|S2|S3|S4> — <Title>

## Brief / Prompt
<verbatim brief or edit specification>

## Iterations & Tool Calls
- Commands / tool calls to first clean compile (0 `E_*`): <count>
- Commands / tool calls to clean finish (0 unresolved `W_*`): <count>
- Total loop breakdown: <brief step log>

## Context & Self-Docs Loaded
| Artifact / Command | Purpose | Bytes |
| --- | --- | --- |
| `archlang context --level starter` | ... | ... |

## Diagnostics & Auto-Fix Outcomes
- Errors/warnings encountered (`E_*`, `W_*`): <list + counts>
- `fix` / `repair` / `finish` outcomes: <what resolved automatically vs. manually; any oscillation or false advice>

## Profile & Intent Results
- `validate --strict`: <pass/fail + summary>
- `lint --profile residential-basic` (hard gate): <pass/fail + findings>
- `lint --profile accessibility-advisory` (benchmark): <findings>
- `lint --profile uk-residential-advisory` + `--taste uk-residential-advisory` (benchmark): <findings / score>
- *(S1 only)* `us-residential-advisory` & `cn-residential-advisory` comparison: <findings / scores>
- `score --brief` / `validate --intent`: <results>

## Visual Inspection & Human Sign-Off
- Playground link: <`archlang link` URL>
- Rendered previews inspected: <paths to `preview.png` / `review.png` / `plan.svg`>
- Agent visual findings: <legibility, collisions, swings, scale, title block>
- Human sign-off: <notes from HITL review>

## Per-Dimension Ratings & Key Footguns
| Lens | Dimension | Rating (R/A/G) | Evidence / Justification |
| --- | --- | --- | --- |
| Lens 1 | Brief Fidelity | | |
| Lens 1 | Architectural & Visual Quality | | |
| Lens 1 | Edit Safety & Constraint Preservation | | |
| Lens 1 | Export Usability | | |
| Lens 2 | Context & Discovery Economy | | |
| Lens 2 | Feedback-Loop & Auto-Fix Reliability | | |
| Lens 2 | DSL Expressiveness & Footgun Rate | | |
| Lens 2 | Surface Ergonomics (CLI vs. MCP) | | |

### Key Footguns & Patterns Worth Stealing
- <bullet list>
```
