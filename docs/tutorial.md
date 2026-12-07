# Tutorial: Building an AI-Assisted Exploration Repo (ArchLang Case Study)

This tutorial walks through how `domesticmouse/archlang-exploration` was built from an empty repository into a structured, reproducible evaluation of [ArchLang](https://archlang.uk/) (`@chanmeng666/archlang@1.71.1` CLI and hosted MCP at `https://mcp.archlang.uk/mcp`).

It serves two purposes side by side:
1. **Reproducing the AI-assisted exploration workflow** — installing project-scoped skills, wiring `AGENTS.md` and GitHub issue tracking, configuring a workspace MCP plugin, running a multi-session `/wayfinder` map with human-in-the-loop visual gates, and publishing a browser-verified interactive showcase.
2. **Running the ArchLang hands-on evaluation** — installing and verifying the CLI offline, grading an 8-dimension rubric across four progressive floor-plan scenarios (`S1`–`S4`), comparing local CLI vs. hosted MCP ergonomics, and compiling live `.arch` examples.

---

## Prerequisites

- **Git** and **GitHub CLI (`gh`)** authenticated against your repository
- **Node.js / npm** (tested with Node `v26.14.0` / npm `11.21.3`)
- **Antigravity** (or an agent harness that discovers `.agents/skills/`, `.agents/plugins/`, and `AGENTS.md`)

---

## End-to-End Timeline

The entire repository was built across **10 top-level agent sessions** (plus 2 delegated subagents), **9 GitHub issues** (`#1`–`#9`), and **14 commits** (`bf1a400`–`f5512f2`) on `2026-12-07`.

```mermaid
flowchart LR
  A["Seed Repo\n(bf1a400–8053f89)"] --> B["Session 1: Skills & MCP\n(e338e83, f9d7ef5)"]
  B --> C["Session 2: Wayfinder Map #1\n& Research #2 (ece0154)"]
  C --> D["Session 3: CLI Verify #3"]
  D --> E["Session 4: Rubric #4\n(ca25561)"]
  E --> F["Sessions 5–8: S1–S4\n(#5–#8, 31a8ce6–975a794, c40471f)"]
  F --> G["Session 9: Verdict #9\n(1fec1df)"]
  G --> H["Session 10: Visual Showcase\n(f5512f2)"]
```

| Phase | Session / Role | Issue(s) | Key Prompt / Action | Commit(s) |
| --- | --- | --- | --- | --- |
| **0. Seed** | Manual | — | Created `LICENSE`, ArchLang CLI instructions, and 35 m² studio brief in `README.md` | `bf1a400`, `aec6eaa`, `8053f89` |
| **1. Tooling** | Session 1 (Setup) | — | `/find-skills` (`ChanMeng666/archlang`, `mattpocock/skills`, `rename-tab`), `/setup-matt-pocock-skills`, `/agy-customizations` | `e338e83`, `f9d7ef5`, *(later `1f45d00`)* |
| **2. Map & Spec** | Session 2 + Research Subagent | [#1](https://github.com/domesticmouse/archlang-exploration/issues/1), [#2](https://github.com/domesticmouse/archlang-exploration/issues/2) | `/wayfinder I'd like to explore /archlang` → 6 scoping Q&As + `ArchLang Spec Researcher` subagent | `ece0154` |
| **3. CLI Check** | Session 3 | [#3](https://github.com/domesticmouse/archlang-exploration/issues/3) | Global CLI install + offline sandbox verification (`--version` to `preview --review`) | *(no repo diff)* |
| **4. Rubric** | Session 4 (`grilling`) | [#4](https://github.com/domesticmouse/archlang-exploration/issues/4) | 6 rubric Q&As → `docs/rubric.md`, S1–S4 ladder, tickets `#6`–`#9` | `ca25561` |
| **5. Experiments** | Sessions 5–8 (`S1`–`S4`) | [#5](https://github.com/domesticmouse/archlang-exploration/issues/5)–[#8](https://github.com/domesticmouse/archlang-exploration/issues/8) | Staged CLI authoring, edits, 2-storey stress test, export sweep & MCP bake-off + HITL sign-off | `31a8ce6`, `cdc7ee3`, `975a794`, `c40471f` *(S3 committed after `#9`)* |
| **6. Synthesis** | Session 9 (`grilling`) | [#9](https://github.com/domesticmouse/archlang-exploration/issues/9), [#1](https://github.com/domesticmouse/archlang-exploration/issues/1) | Locked `2 Green / 6 Amber / 0 Red` scorecard, adoption tiers, 6 DSL patterns → `docs/evaluation.md` | `1fec1df` |
| **7. Showcase** | Session 10 + Browser Subagent | — | Format choice (`ask_question` → self-contained HTML) + `modern-web-guidance` → 7-chapter showcase (`docs/showcase/`) + browser verification | `f5512f2` |

---

## Step 1: Seed the Repository with a Concrete Brief

Before opening an agent session, the repository was seeded manually with three small commits (`bf1a400`, `aec6eaa`, `8053f89`):
1. `LICENSE` and a minimal [README.md](../README.md).
2. ArchLang's 5-step CLI quick-start commands (`skills add`, `spec`, `compile`, `describe`, `validate --strict`, `finish`).
3. A concrete starting **Design brief** verbatim in `README.md`:

```text
Design a studio flat of about 35 m² for one person. It needs one main living/sleeping room, a separate bathroom, and a small entrance hall with the front door. Put a kitchenette along one wall of the main room. The main room needs at least one window.
```

> **Why this matters:** Seeding a concrete brief and baseline instructions in `README.md` before invoking an exploration agent anchors later scoping sessions. Instead of debating hypothetical examples, `/wayfinder` can immediately ground Scenario 1 in an exact brief already checked into the repo.

---

## Step 2: Install Project-Scoped Skills, Agent Docs, and the MCP Plugin

Session 1 configured the entire agent environment **inside the repository** rather than only globally on one machine, so every subsequent session inherited the exact same skills, issue-tracker conventions, and MCP server.

### 2.1 Install skills locally into `.agents/skills/`

Three `/find-skills` prompts installed the domain skills (ArchLang) and workflow skills (`mattpocock/skills` + `rename-tab`) into `.agents/skills/` (tracked in [skills-lock.json](../skills-lock.json)):

```text
/find-skills add ChanMeng666/archlang
/find-skills add mattpocock/skills
```

When prompted whether to install `mattpocock/skills` globally (`-g`) or **in the project**, choosing **in the project** ran:

```bash
npx -y skills add ChanMeng666/archlang --yes
npx -y skills add mattpocock/skills --yes
```

This installed:
- **5 ArchLang skills:** [archlang](../.agents/skills/archlang/SKILL.md), [archlang-brief-to-plan](../.agents/skills/archlang-brief-to-plan/SKILL.md), [archlang-edit-plan](../.agents/skills/archlang-edit-plan/SKILL.md), [archlang-export](../.agents/skills/archlang-export/SKILL.md), and [archlang-review-plan](../.agents/skills/archlang-review-plan/SKILL.md).
- **40 workflow skills** from `mattpocock/skills` (including `wayfinder`, `grill-me`, `research`, `prototype`, `triage`, and `setup-matt-pocock-skills`).

Later in the same setup session, a third prompt added tab-naming support locally (committed later in `1f45d00` alongside `.gitignore`):

```text
/find-skills domesticmouse/skills rename-tab
```

### 2.2 Bootstrap `AGENTS.md` and GitHub Issue Tracking

Next, running the setup skill configured the repo's agent instructions and GitHub tracker:

```text
/setup-matt-pocock-skills
```

Answering the setup prompts (`Yes` for GitHub Issues, `Yes` for default triage labels, and `AGENTS.md` for the instruction file) created:
- [AGENTS.md](../AGENTS.md) — points agents to the GitHub repo, triage labels, and domain doc layout.
- [docs/agents/issue-tracker.md](agents/issue-tracker.md) — `gh` CLI conventions including GitHub sub-issues and native `blocked_by` dependencies.
- [docs/agents/triage-labels.md](agents/triage-labels.md) — ensured all five canonical labels (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`) exist on GitHub.
- [docs/agents/domain.md](agents/domain.md) — single-context layout convention.

Everything was committed and pushed (`e338e83`).

### 2.3 Register the Hosted ArchLang MCP Server as a Workspace Plugin

To compare ArchLang's hosted MCP server against the local CLI without polluting global config, Session 1 added it as a **project-only** Antigravity plugin:

```text
/agy-customizations please add https://mcp.archlang.uk/mcp as an MCP server
```

Choosing **Project only** created two files committed in `f9d7ef5`:

[`.agents/plugins/archlang/plugin.json`](../.agents/plugins/archlang/plugin.json):
```json
{
  "name": "archlang",
  "homepage": "https://archlang.uk/"
}
```

[`.agents/plugins/archlang/mcp_config.json`](../.agents/plugins/archlang/mcp_config.json):
```json
{
  "mcpServers": {
    "archlang": {
      "url": "https://mcp.archlang.uk/mcp"
    }
  }
}
```

> **Why project-scope everything:** Committing `.agents/skills/`, `.agents/plugins/`, and `AGENTS.md` makes the workspace self-contained. Anyone cloning the repo gets the same skills, MCP definition, and GitHub workflow rules automatically.

---

## Step 3: Chart a `/wayfinder` Map and Delegate Primary-Source Research

With tooling in place, Session 2 kicked off the exploration using [wayfinder](../.agents/skills/wayfinder/SKILL.md):

```text
/wayfinder I'd like to explore /archlang
```

> **Skill chaining on turn 1:** Invoking both `/wayfinder` and `/archlang` in the same opening prompt caused the agent to read both `wayfinder/SKILL.md` and `archlang/SKILL.md` on its very first turn before asking Q1, grounding the scoping questions in ArchLang's real workflow immediately.

### 3.1 Narrowing Scope in 6 Questions (Q1–Q6)

Before touching any floor plans, the planning phase asked 6 focused scoping questions to lock down the destination and boundaries:
1. **Destination:** An empirical evaluation report (`docs/evaluation.md`) backed by `.arch` artifacts.
2. **Execution inside the map:** Override Wayfinder's default planning-only mode so the map executes hands-on experiments directly.
3. **Dual evaluation lenses:**
   - **Lens 1:** Practical AI-assisted floor-plan authoring (brief to editable, visually clean drawing and exports).
   - **Lens 2:** Agent-native DSL & tool-loop ergonomics (self-documentation, diagnostics, context cost).
4. **Tooling surface:** Evaluate **both** the local `archlang` CLI and the hosted `archlang_archlang` MCP server.
5. **Scope boundaries:** Keep language/surface audit, baseline studio loop, in-place edits, multi-storey stress test, and export fidelity in scope; explicitly mark photo/PDF tracing (`from-an-image`), OpenPlan3D import, raw Plan JSON/GBNF authoring, and custom wrappers/upstream PRs **out of scope**.
6. **Initial frontier vs. fog of war:** Chart GitHub Map [#1](https://github.com/domesticmouse/archlang-exploration/issues/1) with 4 sharp initial child tickets (`#2`–`#5`), keeping deeper edit/stress/export tickets in the fog until research and rubric decisions settle.

### 3.2 Automatic Research Delegation (`#2`)

As soon as Q6 was confirmed, Wayfinder created Map [#1](https://github.com/domesticmouse/archlang-exploration/issues/1) and `#2`–`#5`, claimed [Audit ArchLang spec and compare CLI vs. MCP surface](https://github.com/domesticmouse/archlang-exploration/issues/2), and dispatched an isolated `ArchLang Spec Researcher` subagent.

The subagent produced [docs/research/archlang-spec-and-surface.md](research/archlang-spec-and-surface.md) (`ece0154`), establishing the baseline facts before any experiment ran:
- **Local CLI (`@chanmeng666/archlang@1.71.1`):** 26 commands, 17 elements, 202 `fixtureCategories`, 284 diagnostic codes (`172 E_*`, `112 W_*`), and 6 export formats (`svg`, `dxf`, `txt`, `json`, `pdf`, `png`).
- **Hosted MCP (`https://mcp.archlang.uk/mcp`):** 13 tools (12 shared + `read_me`, plus 7 MCP resources), omitting 14 CLI-only commands (`impact`, `preview`, `takeoff`, `batch`, `fmt`, etc.), lacking progressive-disclosure flags (`--stage`, `--select`, `--strict`, `--dry-run`, `--expected-hash`), and imposing a 64 KB input cap / 600 req/60 s limit with no `png`/`pdf`/`dxf` export.
- **Sandbox caching discovery:** Populating the npm cache once outside the sandbox allows `@chanmeng666/archlang` (including `@resvg/resvg-js` PNG previews and `pdfkit` PDFs) to run completely offline inside standard sandboxed commands.

---

## Step 4: Install and Verify the ArchLang CLI Offline

To keep context fresh and avoid context rot across a multi-hour exploration, every subsequent ticket was run in a **new session** using the exact same entry prompt:

```text
/wayfinder https://github.com/domesticmouse/archlang-exploration/issues/1
```

*(Paired with `/rename-tab` in each session so open conversation tabs stayed recognizable.)*

In Session 3, Wayfinder picked up the next open, unblocked frontier ticket: [Verify working ArchLang CLI access in this workspace](https://github.com/domesticmouse/archlang-exploration/issues/3).

1. Installed `@chanmeng666/archlang@1.71.1` globally at `/opt/homebrew/bin/archlang` along with optional renderers `@resvg/resvg-js@2.6.2`, `pdfkit@0.20.2`, and `@chanmeng666/archlang-font-cjk@1.0.0`.
2. Verified all core commands **offline inside the sandbox** against a scratch plan (leaving `git status` completely clean):
   - `archlang --version`, `archlang spec` (`30,301` bytes), `archlang manifest --json`
   - `archlang compile` to `svg`, `dxf`, `pdf`, and `txt`
   - `archlang validate --strict --json`
   - `archlang impact --set W=4500 --lock bedroom --json` (pass) and `--lock living` (`exit 2`, `E_LOCKED_ELEMENT_CHANGED`)
   - `archlang preview` PNG (`1600×1102`) and `--review` PNG (`1600×1217`)

> **macOS Gotcha:** Always invoke `archlang <subcommand>`, never bare `arch` — macOS owns `/usr/bin/arch` for CPU architecture selection.

---

## Step 5: Grill Out the Rubric and 4-Rung Scenario Ladder

Session 4 claimed [Define the evaluation rubric and scenario ladder](https://github.com/domesticmouse/archlang-exploration/issues/4) (`wayfinder:grilling`) and walked through 6 design questions (`Q1`–`Q6`) to lock in [docs/rubric.md](rubric.md) (`ca25561`):

1. **Scoring model:** **Red / Amber / Green** per dimension backed by explicit **Hard Pass/Fail Gates** (failing any hard gate caps the dimension at **Red**), rather than arbitrary numeric weights.
2. **Lens 1 (Floor-Plan Authoring, 4 dimensions):** *Brief Fidelity*, *Architectural & Visual Quality*, *Edit Safety & Constraint Preservation*, and *Export Usability*.
3. **Lens 2 (Agent-Native DSL, 4 dimensions):** *Context & Discovery Economy*, *Feedback-Loop & Auto-Fix Reliability*, *DSL Expressiveness & Footgun Rate*, and *Surface Ergonomics (CLI vs. MCP)*.
4. **Lint & taste profile baseline:** Gate every residential scenario on `validate --strict` + `lint --profile residential-basic`; benchmark every scenario against `accessibility-advisory` and `uk-residential-advisory` (lint + taste); spot-check `us-residential-advisory` and `cn-residential-advisory` once in S1.
5. **4-rung scenario ladder (`S1`–`S4`):** Studio flat baseline → in-place studio edits → 2-storey terraced house stress test → export sweep + CLI-vs-MCP bake-off.
6. **Evidence protocol:** Standardize every `experiments/<nn>-<slug>/` folder with `.arch` sources, rendered outputs, a structured `notes.md` scorecard, and **mandatory human visual sign-off** before closing the ticket.

Once `#4` closed, the fog of war cleared into child tickets `#6`–`#9`, wired with GitHub native `blocked_by` dependencies.

---

## Step 6: Run the Four Hands-On Experiments (S1–S4)

Sessions 5 through 8 each followed the same disciplined execution loop:

```text
Fresh session: /wayfinder .../issues/1 (+ /rename-tab)
  └─► Claim next unblocked frontier ticket
        └─► Staged ArchLang CLI workflow:
              validate --stage <rooms|walls|openings|fixtures> --json
                → fix --dry-run / fix → finish --dry-run / finish
                → validate --strict && lint --profile residential-basic --strict && validate --intent intent.json
                → preview --review + link (Playground URL)
        └─► Agent inspects rendered PNGs
        └─► Pause for Human Visual Sign-Off ("Lgtm")
        └─► Record approval in notes.md → commit → close ticket → append summary to Map #1
```

### S1 — Baseline 35 m² Studio Flat (`#5`)

- **Artifacts:** [`experiments/01-studio-flat/`](../experiments/01-studio-flat/notes.md) (`31a8ce6`)
- **What ran:** Authored the `README.md` 35 m² studio brief incrementally using `--stage` (`rooms` → `walls` → `openings` → `fixtures`) with an explicit [intent.json](../experiments/01-studio-flat/intent.json) contract.
- **Metrics:** **6 validation/compile calls** across Stages 1–4 (`held_back` dropped `10 → 6 → 1` as stages unlocked), `6/6` `validate --intent` (`35.00 m²` GIA, `score --brief` `1.0`), `0 W_*` across `residential-basic`, `uk`, `us`, and `cn` profiles (`accessibility-advisory` flagged 2 `W_PATH_TOO_NARROW` warnings).
- **Key finding (why visual QA is non-negotiable):** Even after `validate --strict` and `lint` passed with `0` warnings, inspecting [preview.png](../experiments/01-studio-flat/preview.png) caught two real defects: `studio_bed` slightly overlapped the south jamb of `w_studio_e`, and `studio_table` was left-aligned rather than centered under `studio_sofa`. One visual-fix edit resolved both before human sign-off (`"Experiment studio flat lgtm"`).

### S2 — Targeted In-Place Edits (`#6`)

- **Artifacts:** [`experiments/02-studio-edits/`](../experiments/02-studio-edits/notes.md) (`cdc7ee3`)
- **What ran (starting from `00-baseline.arch`):**
  1. **Edit 1 — Parametric resize ([01-parametric-resize.arch](../experiments/02-studio-edits/01-parametric-resize.arch)):** Changed `let BATH_H = 2600` → `2200` (deriving `HALL_H = 3000`). Verified pre-edit with `archlang impact --set BATH_H=2200 --lock ...` and post-edit with `impact --against 00-baseline.arch --lock ...`. Held `16/16` locked elements and `35.00 m²` GIA on the first try.
  2. **Edit 2 — Structural alcove + pocket/sliding doors ([02-structural-and-door.arch](../experiments/02-studio-edits/02-structural-and-door.arch)):** Converting `room id=studio` into an L-shaped `polygon` hit `E_KEEP_MEASURE` because `keep min clear` only measures rectangular rooms. Switching to an interior partition `wall id=w_alcove`, `door id=d_storage sliding`, `door id=d_studio pocket`, and `in studio anchor top-right flush` converged cleanly on attempt 3 with `20/20` locked elements held.
  3. **Edit 3 — Intentional constraint-violation probes ([03-constraint-violation.arch](../experiments/02-studio-edits/03-constraint-violation.arch)):** Triggered `W_KEEP_VIOLATED`, `E_LOCKED_ELEMENT_CHANGED`, and `E_LOCK_UNNAMED`.
- **Key guardrail discovered:** `archlang impact` exits `0` when `keeps.broke` fails as long as `--lock` passes (Probe 3a). Always pair `impact` with `validate --strict`.

### S3 — Two-Storey Terraced House Stress Test (`#7`)

- **Artifacts:** [`experiments/03-two-storey-townhouse/`](../experiments/03-two-storey-townhouse/notes.md) (`c40471f`)
- **What ran:** Compact 2-storey, 2-bedroom terraced house (`9` rooms + `Rear Patio`, `90.48 m²` GIA) exercising `level 0` / `level 1`, a turning `stair` shaft (`14` risers at `192.857 mm`) + `void` + `keep stacked` (`residual_mm: 0`), structural `axes`, `component sleep_bay` + `place ... mirror x`, `site`, `suggest`, and `describe --facts stairs,clearances,quantities`.
- **Auto-fix highlight:** `archlang fix` automatically resolved `W_FIXTURE_BACK_TO_ROOM ×2` inside the shared `component` in `1` pass (`passes: 1`), propagating cleanly across both mirrored bedroom instances.
- **Human-in-the-loop check:** During visual sign-off, you asked *"Where are the stairs between levels?"* — prompting an explicit check of `preview.L0.png` and `preview.L1.png` (`UP` / `DN` in the north-west corner) before approving (`"Lgtm"`) and closing ticket `#7` ahead of S4 and `#9`. Later in Session 7 (right before Session 10), `"git commit"` committed the S3 experiment (`c40471f`), `"gitignore .DS_Store"` added `.gitignore`, and `1f45d00` committed the `rename-tab` skill and `skills-lock.json`.

### S4 — Export Fidelity Sweep & CLI-vs-MCP Bake-Off (`#8`)

- **Artifacts:** [`experiments/04-exports-and-surfaces/`](../experiments/04-exports-and-surfaces/notes.md) and [metrics.json](../experiments/04-exports-and-surfaces/mcp-bakeoff/metrics.json) (`975a794`)
- **Part A — Export sweep (`S1` + `S3`):**
  - **Clean wins:** `svg` with AIA Inkscape layer groups (`--accessible`, `--overlay circulation`, `--theme`), crisp `1×`/`2×` `png` + `preview --review` (showing `9` red callout rings and `5` zoomed crops on `violation.review.png`), **100% pure-vector** `pdf` (`pdfkit`, exact physical CTM scaling at `A3 1:50`), metric `AC1015` `dxf` with 19 AIA layers, exact `takeoff` parity with `describe --facts quantities`, and compressed `#z=` Playground `link`s.
  - **Broken edges found:** `archlang batch` silently dropped Level 1 on multi-storey PDFs; `A4 1:100` pushed south dimensions across `Rear Patio` and collided room labels on S3; Plan JSON (`--from-json`) stripped `level`, `stair`, `void`, `axes`, `zone`, `place`, `keep`, `schedule`, and `legend`.
- **Part B — Controlled CLI vs. Hosted MCP replay (`S1` 19 calls + `S2` Edit 1 4 calls):**
  - **Upfront schema tax:** `14,588 B` always loaded on MCP vs. `0 B` on CLI (`context --level starter` = `3,128 B` on demand).
  - **Wire payload bloat:** **1.55×** overall on S1 (`2.95×` in Stages 1–4), **2.26×** on S2 Edit 1, and **19.2×** on S3 `describe` (`64,568 B` vs. `3,357 B` with `--select`).
  - **Parity & drift gaps:** MCP `fix` was a silent no-op on `W_FIXTURE_BACK_TO_ROOM` (missing `lint()` fixes); MCP failed at `65,906 B` (`E_INPUT_TOO_LARGE`, `64 KB` cap), lacked `png`/`pdf`/`dxf`/`impact`/`preview --review`, and drifted on `A4` scale checks relative to `1.71.1` CLI.

---

## Step 7: Synthesize the Final Verdict and Close the Map

Session 9 claimed the final ticket [Synthesize final ArchLang evaluation verdict and docs/evaluation.md](https://github.com/domesticmouse/archlang-exploration/issues/9) (`wayfinder:grilling`). Across 4 confirmation questions (`Q1`–`Q4`), it locked the findings into [docs/evaluation.md](evaluation.md) (`1fec1df`), updated `README.md`, and closed both `#9` and Map [#1](https://github.com/domesticmouse/archlang-exploration/issues/1).

### Final Scorecard Summary

- **Overall:** **`2 Green` / `6 Amber` / `0 Red`** (all hard pass/fail gates in `docs/rubric.md` passed).
- **Green:** *Brief Fidelity* (Lens 1) and *Context & Discovery Economy* (Lens 2).
- **Amber:** *Architectural & Visual Quality*, *Edit Safety & Constraint Preservation*, *Export Usability*, *Feedback-Loop & Auto-Fix Reliability*, *DSL Expressiveness & Footgun Rate*, and *Surface Ergonomics (CLI vs. MCP)*.

### Three-Tier Practitioner Verdict & Operating Stack

1. **Adopt now:** CLI-first schematic and conceptual residential authoring (`A3 1:50` vector PDF, metric `AC1015` DXF, deterministic `takeoff`).
2. **Adopt with explicit guardrails:** Pair `impact` with `validate --strict`; avoid `room polygon` under `keep min clear`/`equal width`; watch `grid 100` door-width snapping; pass `--level <n>` with `describe --zone`; separate `residential-basic` from `accessibility-advisory`.
3. **Do not rely on yet:** Zero-review autonomous generation, hosted-MCP-only pipelines on real/multi-storey work, `archlang batch` on multi-storey inputs, dense `A4 1:100` sheets over outdoor zones, and round-trip Plan JSON (`--from-json`).

Recommended CLI-first loop from [docs/evaluation.md](evaluation.md):

```text
Brief + intent.json
  └─► Incremental authoring: validate --stage <rooms|walls|openings|fixtures> --json
        └─► Pre-edit checks (on edits): impact --set/--against --lock <explicit_ids>
              └─► Sheet + fixes: fix --dry-run → fix → finish --dry-run → finish
                    └─► Hard gates: validate --strict && lint --profile residential-basic --strict && validate --intent intent.json
                          └─► Mandatory QA: preview --review (vision check) + link (human sign-off) → compile -f pdf / dxf / takeoff
```

---

## Step 8: Build and Browser-Verify an Interactive Visual Showcase

After closing Map `#1`, Session 10 turned the evaluation findings into an interactive artifact starting from this prompt:

```text
please create a visual showcase of ArchLang capabilities. Show code, with explanations, and teh generated floorplans.
```

Before writing code, the agent asked one clarifying `ask_question` (*"What format would you like the visual showcase delivered in?"*), and you chose the recommended **self-contained interactive HTML showcase page (`docs/showcase/index.html`)** with side-by-side code, explanations, embedded SVG floorplans, and theme/storey toggles. Session 10 also consulted `modern-web-guidance` for accessible `<dialog>` lightbox and dark-mode toggle patterns, then built a reproducible pipeline:
1. Authored **9 real `.arch` files** across **7 capability chapters** in [docs/showcase/examples/](showcase/examples/):
   - `01-relational-flat.arch` & `01b-relational-flat-resized.arch` (relational graph & `impact` diff)
   - `02-openings-materials-renovation.arch` (doors, windows, materials, `demolish`/`new`, `takeoff`)
   - `03-curves-and-site.arch` (`arc` walls, `room polygon`/`circle`, `site`, `outdoor`, `-f txt`)
   - `04-parametric-components.arch` (functions, arrays, loops, `component`/`place ... mirror x`, themes)
   - `05-two-storey-townhouse.arch` (multi-storey `level`, `stair`, `void`, `axes`, `keep stacked`)
   - `06-themes-and-sheets.arch` (`blueprint` / `dark` / `warm` themes & title blocks)
   - `07a-flawed-draft.arch` & `07b-repaired-clean.arch` (`preview --review` diagnostic callout loop vs. clean plan)
2. Wrote [docs/showcase/build.mjs](showcase/build.mjs), which runs `archlang` over those sources and emits a single self-contained [docs/showcase/index.html](showcase/index.html) (`node docs/showcase/build.mjs`).
3. Served the page over a temporary local HTTP server and delegated a **browser subagent** to verify all 7 chapters, dark/light theme toggles, the fullscreen `<dialog>` lightbox zoom, network requests, and screenshots before `git commit && git push` (`f5512f2`).

---

## Step 9: Reusable Playbook for Your Next Exploration

### 6 Agentic Workflow Habits Worth Reusing
1. **Seed a concrete brief in `README.md` first** — gives scoping sessions an immediate, falsifiable target.
2. **Check skills, workspace MCP plugins, and `AGENTS.md` into Git** — ensures every fresh session starts with identical tools and issue-tracker rules.
3. **Run `/wayfinder` with one ticket per fresh session** — prevents context rot while keeping state in GitHub Issues and repo files (`docs/rubric.md`, `experiments/*/notes.md`).
4. **Separate research, rubric grilling, and execution** — lock hard gates and scenarios before running experiments so results aren't rationalized after the fact.
5. **Enforce human visual sign-off before committing/closing** — rendered outputs expose layout and legibility defects that passing linters miss.
6. **Chain `/skill` triggers on turn 1** — invoking `/wayfinder` alongside `/archlang` loads both workflow and domain rules before scoping even starts.

### 5 ArchLang Takeaways
1. **Use the local CLI, not hosted MCP, for real authoring** — zero upfront schema tax, `--stage`/`--select` context economy, `impact --lock`, full `fix`, and offline `pdf`/`dxf`/`png`/`preview --review`.
2. **Author incrementally with `--stage` and `intent.json`** — keeps diagnostics focused on the active layer (`held_back` counts) and mechanically verifies room/adjacency requirements.
3. **Pair `impact --lock` with `validate --strict`** — `impact` exits `0` when `keeps.broke` fails if locks hold.
4. **Never skip `preview --review` PNG inspection** — strict lint does not catch every furniture/window overlap or alignment bug.
5. **Respect current no-go edges** — avoid `archlang batch` on multi-storey inputs, watch `grid 100` snapping, avoid `A4 1:100` on dense footprints with outdoor zones, and don't treat Plan JSON (`--from-json`) as lossless.
