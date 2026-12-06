# ArchLang Spec & Surface Audit (CLI vs. MCP)

Primary-source audit of ArchLang **v1.71.1** (`@chanmeng666/archlang` CLI and the project-configured `archlang_archlang` MCP server at `https://mcp.archlang.uk/mcp`) for [Wayfinder Map #1](https://github.com/domesticmouse/archlang-exploration/issues/1) / [Ticket #2](https://github.com/domesticmouse/archlang-exploration/issues/2).

## Primary Sources Inspected

- **MCP Server (`archlang_archlang`, hosted HTTP at `https://mcp.archlang.uk/mcp`)**:
  - `.agents/plugins/archlang/mcp_config.json` & `.agents/plugins/archlang/plugin.json`
  - MCP tool schemas & instructions: `/Users/brett/.gemini/antigravity/mcp/archlang_archlang/*.json` (13 tools) and `instructions.md`
  - MCP tool call: `read_me`
  - MCP resources: `archlang://spec`, `archlang://capabilities`, `archlang://context`, `archlang://schema`, `archlang://intent-schema`, `archlang://grammar`, `ui://archlang/viewer`
- **CLI (`@chanmeng666/archlang@1.71.1`)**:
  - `npx -y @chanmeng666/archlang --version`, `--help`, `manifest --json`, `context --level starter`, `context --section <spec|workflow|cli|errors>`, `lint --rules --json`, `explain <CODE> --json`
  - Package metadata and artifacts in the cached npm package (`package.json`, `spec.llm.md`, `llms-full.txt`, `dist/cli.js`, `README.md`)

> **Version / drift note:** The npm CLI is `1.71.1` (`manifest --json`, `package.json`). The hosted MCP server's `archlang://spec` resource (30,301 bytes) is byte-identical to the CLI's `spec.llm.md`, while `archlang://context` (183,579 bytes) shows minor ahead-of-release wording differences from `1.71.1`'s `llms-full.txt` (184,627 bytes) — e.g., `W_ANNOTATION_OVERLAP` mentioning `section mark` and `outdoor` labels, and `W_DRAWING_OVERFLOW` wording.

---

## 1. Complete Language Surface Summary

*(Sources: `archlang://spec`, `archlang://grammar`, `archlang manifest --json`, `archlang lint --rules --json`)*

### Core Semantics & Units
- **Units:** Millimetres (`units mm`). Unit suffixes fold to mm (`3.5m` = 3500, `40cm` = 400, `20mm` = 20, `12ft6in` = 3810, `1in` = 25 rounded half away from 0). Bare numbers are mm (`archlang://spec`).
- **Coordinate system:** Top-left origin; `+x` goes right, `+y` goes **down** (screen/SVG convention). Tuples `(x, y)`, sizes `WxH` or `<expr> x <expr>` (`archlang://spec`).
- **Evaluation:** Pure, expand-time (`let`, `for`, `if`, functions evaluate during compile). Comments `# …`. String interpolation `"{expr}"` (`archlang://spec`).
- **Identifiers:** Optional `id=<ident>` right after the element keyword (or after the kind word on `furniture`, `door`, `window`, `outdoor`, `wall`). Omitting `id=` auto-generates an id (`archlang://spec`).

### Plan Structure & Sheet Settings
*(Sources: `archlang://spec`, `archlang://grammar`, `manifest --json`)*
- Top-level header: `plan "Title" { … }`
- Settings & sheet controls:
  - `units mm`, `grid <mm>`, `paper A4|A3|A2|A1|A0 [landscape|portrait]`, `scale <1:n> [hidden] | hidden`
  - `north up|down|left|right|<deg> [hidden] | hidden`
  - `dims auto [overall|rooms|walls|all]`
  - `accTitle "…"`, `accDescr "…"` (plan-level only; emitted into SVG `<title>`/`<desc>` with `--accessible`)
  - `height <mm> [clear <mm>]` (defaults in `manifest.datum`: `storeyHeight` 3000, `doorHead` 2100, `windowSill` 900, `windowHead` 2100, `casedOpeningHead` 3000, `maxHeight` 100000), `datum level <int>`
  - `sheet text { … }`, `title { project|drawn_by|date|number|revision "…" } | hidden`, `notes "…" …`, `legend [all]`, `schedule rooms|openings [net]`
  - `theme blueprint|mono|dark|presentation|rendered`, `theme [<name>] { … }`, `theme from "#rrggbb"`, `style <kind> { … }`

### Elements (17 in `manifest.elements`)
`wall`, `room`, `door`, `window`, `opening`, `furniture`, `dim`, `column`, `stair`, `elevator`, `escalator`, `roof`, `void`, `outdoor`, `fence`, `walls`, `section` (`manifest --json`).

Key capabilities and placement sugar (`archlang://spec`, `archlang://grammar`):
- **Walls (`wall`, `walls`):**
  - `wall [id=…] <category> thickness <mm> [material poche|concrete|brick|insulation|tile|none [scale <n>] [angle <deg>]] [height <mm>] [status existing|demolish|new] { (x,y) … [arc (x,y) radius <mm> [cw|ccw] [major]] [close] } | between <A> and <B> | around [<A> …]`
  - `walls from rooms exterior <mm> partition <mm> [status <s>] [{ except … | open [id=] between <A> and <B> [width <mm>] | between … thickness <mm> }]`
- **Rooms (`room`, `strip`):**
  - Rectangular (`at (x,y)` or relational `right-of|left-of|below|above <roomId> [align <edge>] [gap <mm>]` + `size <W>x<H>`), polygonal (`polygon (x,y)…` with optional `arc` vertices), or circular (`circle at (cx,cy) radius <mm>`).
  - Clauses: `label "…" [at (x,y)]`, `uses <13 kinds>` (`living`, `kitchen`, `dining`, `bedroom`, `bath`, `wc`, `hall`, `circulation`, `storage`, `utility`, `office`, `entry`, `garage`), `floor <7 kinds>` (`tile`, `paving`, `deck`, `concrete`, `timber`, `carpeting`, `stone`).
  - Room datums: `r.top`, `r.bottom`, `r.left`, `r.right`, `r.cx`, `r.cy`, plus compass datums `r.north|south|west|east` (at `north up` root).
  - `strip <right|left|down|up> at (x,y) gap <mm> [height|width <mm>] { room … }` expands to absolute rooms.
- **Openings (`door`, `window`, `opening`):**
  - Hosted (`on <wall|room.edge> at <pos>`, `between <A> and <B> at <pos>`) or absolute (`at (x,y) wall <id|category>`). `<pos>` supports expression in mm, `center`, `<mm> from start|end|<room>.<edge>`, `corner <room.edge>`, `<expr>%`, or `axis <label>`.
  - **Door kinds (8):** `hinged` (default), `sliding`, `barn`, `bifold`, `pocket`, `garage`, `double`, `glazed_sliding`, with per-kind clause validation (`hinge`, `swing`, `slide`, `open`, `head`).
  - **Window kinds (5):** `fixed`, `casement`, `tilt`, `tilt_turn`, `sliding`, with `hinge left|right`, `sill`, `head`.
  - **Opening:** leafless cased opening connecting rooms in the access graph (`head` defaults to host wall height).
- **Furniture (`furniture`):**
  - 202 catalogued `fixtureCategories` (including aliases) in `manifest --json`; uncatalogued names draw as labelled rectangles.
  - Placement: `at (x,y)`, `against wall <id|category> [segment <n|north|south|east|west|containing <edge>>] [offset <mm>] [side left|right]`, `against <room>.<edge> [offset <mm>]`, or `in <roomId> (centered | anchor <9-point> [flush] [inset <mm>])`.
  - Clauses: `size <W>x<H>` (omissible for catalogued auto-sized pieces), `label "…"`, `rotate 0|90|180|270 | facing <id>`, `mirror`, `clear front|sides <mm>`, `in <roomId>`.
- **Dimensions, Circulation, Structure & Site:**
  - `dim [faces|clear] (x,y)->(x,y) [offset <mm>] [text "…"]`, plus curve forms `dim radius <wallId> [segment <n>]` and `dim diameter <roomId>`.
  - `column`, `stair` (straight flight or `{ flight … landing [winders 2..8] … }` turning stair; shared `id` across `level` blocks forms a vertical shaft), `elevator`, `escalator`.
  - `roof (overhang <mm> [wall <id>] | polygon (x,y)…)`, `void` (rect/poly floor opening with optional `rail`), `outdoor` (11 surface kinds: `lawn`, `planting`, `paving`, `deck`, `gravel`, `water`, `driveway`, `patio`, `balcony`, `sand`, `soil`), `fence` (`picket|panel|post`), `section`.

### Scripting, Modularity, Multi-Storey & Constraints
*(Sources: `archlang://spec`, `archlang://grammar`)*
- **Scripting:** `let NAME = expr`, `let f(a, b) = expr` (built-ins: `min`, `max`, `abs`, `sqrt`, `floor`, `ceil`, `round`, `len`, `str`), `for i in lo..hi { … }`, `if … else …`, `set <element>(attr: value)`, arrays `[…]`, operators `+ - * / % == != < > <= >= && || !`. Deprecated forms: bare reassignment `NAME = expr` (`W_REASSIGN_DEPRECATED`) and `while` (`W_WHILE_DEPRECATED`).
- **Modularity:** `component name(args) { … }`, inline `name(args)`, namespaced `place name(args) as <alias> at (x,y) [rotate] [mirror x|y]`, and `import "file.arch" : items` / `import "wing.arch" as <alias>`.
- **Multi-storey & organization:** `level <int> ["Name"] [height <mm>] [slab <mm>] [clear <mm>] { … }` (ascending integers), `zone <id> ["Label"] { … }`, `axes { x at … y at … }`, `site { street … hemisphere … boundary … ground … }`.
- **Invariants (`keep`):** `align`, `equal width|depth`, `offset … from`, `min clear`, `on axis`, `stacked … on levels`, `fixed … at`, graded `hard` (default; `W_KEEP_VIOLATED`, fails `--strict`), `soft`, or `advisory`.

### Lint Profiles, Diagnostics, Limits & Export Formats
*(Sources: `manifest --json`, `lint --rules --json`, `archlang://capabilities`, `explain`)*
- **5 Lint Profiles (`manifest.lint.profiles`):**
  1. `residential-basic` (`assumeDwelling: true`)
  2. `accessibility-advisory` (`minDoorWidthMm: 850`, `minRoomAreaM2: 5`, `swingClearanceMm: 150`, `doorwayLandingMm: 450`, `minPathClearWidthMm: 900`, `wcSideClearanceMm: 450`, `exitApproachMm: 1220`, `exitApproachPullMm: 1525`)
  3. `cn-residential-advisory` (`roomAreaMeasure: "net"`, `minRoomAreaByUseM2`: bedroom 5 / living 10 / kitchen 4, `minDoubleBedroomAreaM2: 9`, `minEntryPassageWidthMm: 1200`, `stairMaxRiseMm: 200`, `stairMinGoingMm: 220`)
  4. `uk-residential-advisory` (`roomAreaMeasure: "net"`, bedroom 7.5 m² / 2150 mm short side, double bedroom 11.5 m² / 2550 mm, main double 2750 mm, `garageDepthMm: 6000`, `stairMaxPitchRatio: 0.9004`)
  5. `us-residential-advisory` (`roomAreaMeasure: "net"`, living/dining/bedroom 6.5 m² / 2134 mm, `wcSideClearanceMm: 381`, `stairMaxRiseMm: 196.85`, `stairMinGoingMm: 254`, `exitApproachMm: 914`)
- **4 Taste Profiles (`manifest --json` `validate`/`score` `--taste`):** `generic`, `cn-residential-advisory`, `uk-residential-advisory`, `us-residential-advisory`.
- **Diagnostic Catalog (`manifest.errorCodes`):** **284 total codes** — **172 `E_*` errors** and **112 `W_*` warnings**.
- **Compiler Budgets (`archlang://capabilities`, `explain`):**
  - `E_ELEMENT_LIMIT`: 5,000 elements per resolution/storey
  - `E_STEP_LIMIT`: 5,000,000 evaluation steps
  - `E_DRAWING_LIMIT`: 300,000 estimated drawing primitives (and max 200 wrapped 57-char lines in `notes`)
  - `E_KEEP_LIMIT`: 1,000 `keep` statements or >64 targets/levels in one `keep`
  - `E_DIAGNOSTIC_LIMIT` / `W_DIAGNOSTIC_LIMIT`: 500 diagnostics cap
  - `E_IMPORT_LIMIT`: 5,000,000 steps or >200 storeys on `archlang import`
  - `E_RANGE_LIMIT`, `E_WHILE_LIMIT`: loop safety caps
- **6 Export Formats (`manifest.formats`):**
  - Zero-dependency: `svg`, `dxf`, `txt`, `json` (Plan JSON conforming to `archlang://schema`, `$id: https://archlang.uk/plan.schema.json`)
  - Optional-dependency: `pdf` (`pdfkit`), `png` (`@resvg/resvg-js`)

---

## 2. Side-by-Side CLI vs. MCP Capability Matrix

*(Sources: `archlang manifest --json`, `archlang://capabilities`, `/Users/brett/.gemini/antigravity/mcp/archlang_archlang/*.json`, `read_me`)*

The CLI exposes **26 commands**. The local stdio MCP server (`@chanmeng666/archlang-mcp`) exposes **12 tools**; the hosted MCP server (`https://mcp.archlang.uk/mcp`) adds **`read_me`** (13 tools total) plus **7 MCP resources** and HTTP `/svg/<payload>` and `/check` endpoints (`archlang://capabilities`, `read_me`).

### A. Shared Surface (12 Tools/Commands) — Parity & Flag Gaps

| Tool / Command | MCP Parameters (`/mcp/*.json`) | CLI-Only Flags Missing from MCP (`manifest --json`) | Behavioral / Parity Notes |
| --- | --- | --- | --- |
| `compile` | `source`, `plan_json`, `format` (`svg\|txt\|json\|png`), `level`, `width`, `overlay` (`circulation`), `accessible` | `--out` (`-o`), `--format dxf\|pdf`, `--scale` (`-s`), `--cols`, `--charset`, `--theme`, `--error-svg`, `--acc-id-prefix`, `--install`, `--import-root`, `--view` *(deprecated)* | MCP lacks `dxf` and `pdf`; hosted MCP also disables `png` (`E_PNG_DEPENDENCY` / no renderer) and `import` (`E_IMPORT_NOT_FOUND`). |
| `validate` | `source`, `strict`, `graph`, `intent`, `profile`, `taste` | `--feedback`, `--stage` (`brief\|rooms\|walls\|openings\|fixtures\|drafting`), `--code`, `--severity`, `--import-root` | `validate.json` notes: broken `soft` `keep`s are not weighed in MCP `next` yet, whereas CLI `validate` names them. |
| `describe` | `source` | `--room`, `--zone`, `--select`, `--level`, `--facts` (`symmetry\|syntax\|depends\|clearances\|quantities\|stairs`), `--waste`, `--import-root` | MCP always returns the full `describe` payload and cannot request opt-in `--facts` (`quantities`, `stairs`, `clearances`, `syntax`, `symmetry`, `depends`). |
| `lint` | `source`, `profile` | `--strict`, `--rules`, `--code`, `--severity`, `--import-root` | MCP cannot print `--rules` provenance or filter by `--code`/`--severity`. |
| `score` | `source`, `brief` *(required)* | `--taste`, `--import-root` | MCP `score` requires `brief` and cannot run standalone `--taste` scoring (CLI `score --taste <profile>`). |
| `fix` | `source`, `unsafe` | `--out`, `--dry-run`, `--backup`, `--force`, `--expected-hash`, `--import-root` | Per `archlang://capabilities`, MCP `fix` reads only `compile`'s diagnostics; **CLI `archlang fix` also reads `lint`'s diagnostics and proves `while` rewrites**, exclusively fixing 10 `W_*` codes (`W_ALIAS_MATCH`, `W_DIM_INSIDE`, `W_DIM_OVERLAP`, `W_FIXTURE_BACK_TO_ROOM`, `W_POCKET_RUN`, `W_SWING_OBSTRUCTED`, `W_WHILE_DEPRECATED`, and under `--unsafe`: `W_DIM_TEXT_MISMATCH`, `W_DOORWAY_BLOCKED`, `W_FOOTPRINT_TRANSPOSED`, `W_SEAT_DRAWN_TWICE`). |
| `finish` | `source`, `only`, `reissue` | `--out`, `--dry-run`, `--backup`, `--expected-hash`, `--import-root` | MCP returns modified `source` string; CLI writes in-place or to `-o` with diff/backup/hash guard. |
| `repair` | `source` | `--out`, `--expected-hash` | Same core geometry corrector; CLI adds file IO and optimistic-locking hash check. |
| `suggest` | `source` | `--import-root` | Parity on single-file plans; CLI supports `import` resolution via `--import-root`. |
| `complete` | `source`, `at` | *(only `--json`, `--quiet`)* | Exact functional parity. |
| `explain` | `code` | *(only `--json`)* | Exact functional parity. |
| `link` | `source` | *(only `--json`, `--quiet`)* | Exact functional parity. |

### B. CLI-Only Commands (14 Commands)

From `manifest --json` and `archlang://capabilities`:
- **File & Batch Rendering:** `batch` (concurrent multi-file render with `-j`), `md` / `markdown` (compile fenced ```` ```arch ```` blocks in Markdown), `preview` (PNG rasterizer with `--review` warning/crop sheet or `--ascii` text preview), `watch` (interactive recompile on save).
- **Analysis & In-Place Editing Safety:** `impact` (`--set NAME=value` or `--against <old.arch>` with `--lock <ids>` to prove locked elements did not move/resize/re-host), `takeoff` (CSV/Markdown quantity takeoff with `--waste`), `ast` (unexpanded span-bearing AST JSON), `reroll` (offer/verify byte-identical `for` loop refactorings), `fmt` (canonical source formatter).
- **Scaffolding, Ingestion & Self-Documentation:** `new` / `init`, `import` (`--from openplan3d`), `manifest` / `capabilities`, `spec`, `context` (`--level starter|full`, `--section spec|workflow|cli|errors`).

### C. MCP-Only Capabilities & Hosted Constraints

From `list_resources`, `read_me`, `archlang://capabilities`, and `.agents/plugins/archlang/mcp_config.json`:
- **Hosted-only tool:** `read_me` (348 B schema; summarizes hosted caps, endpoints, and workflow).
- **7 MCP Resources:** `archlang://spec`, `archlang://context`, `archlang://schema`, `archlang://intent-schema`, `archlang://grammar`, `archlang://capabilities`, and `ui://archlang/viewer` (interactive MCP App viewer for `compile` results with pan/zoom and lint findings).
- **Hosted HTTP endpoints (`mcp.archlang.uk`):** `GET /svg/<payload>` (unpinned 5-min cached SVG from `link` `#z=` payload, with `Content-Location: /v/<render version>/svg/<payload>`) and `POST /check` (runs `archlang lint` JSON over HTTP).
- **Hosted-only limits (`read_me`, `archlang://capabilities`):**
  - **64 KB argument cap:** Any single tool argument (`source`, `plan_json`, `intent`) > 64 KB fails immediately with `E_INPUT_TOO_LARGE`.
  - **Rate limit:** 600 `/mcp` or `/check` requests (or 3,000 `/svg/` renders) per 60 s per IP (`E_RATE_LIMITED`).
  - **No `png` renderer** (`compile` with `format: "png"` is unavailable on hosted MCP) and **no local filesystem `import`s** (`E_IMPORT_NOT_FOUND`). Local CLI and local stdio MCP (`@chanmeng666/archlang-mcp`) have neither the 64 KB cap nor the rate limit.

---

## 3. Context-Size & Token-Cost Observations

*(Measured directly from `/Users/brett/.gemini/antigravity/mcp/archlang_archlang/*.json`, MCP `read_resource` outputs, and CLI command outputs)*

### MCP Schema & Resource Footprint
- **Always-loaded tool definitions (13 `.json` schemas):** **13,697 bytes** total across the 13 tools (`compile.json` 2,438 B, `validate.json` 2,279 B, `finish.json` 1,675 B, `describe.json` 1,071 B, `suggest.json` 1,021 B, `fix.json` 869 B, `score.json` 826 B, `link.json` 732 B, `explain.json` 687 B, `repair.json` 633 B, `lint.json` 589 B, `complete.json` 529 B, `read_me.json` 348 B) plus `instructions.md` (891 B).
- **MCP Resources (loaded on demand via `read_resource`):**
  - `archlang://spec`: **30,301 bytes** (241 lines)
  - `archlang://context`: **183,579 bytes** (1,194 lines) — full cold-start bundle
  - `archlang://schema`: **50,148 bytes** (1,315 lines) — Plan JSON Schema
  - `archlang://grammar`: **15,885 bytes** (224 lines) — GBNF grammar
  - `archlang://intent-schema`: **14,563 bytes** (354 lines) — Brief Intent JSON Schema

### CLI On-Demand Footprint & Narrowing Controls
Per `instructions.md` and `archlang://context` ("prefer the CLI when you have a shell; it costs nothing in context until called"), the CLI avoids upfront schema overhead and supports progressive narrowing:
- **Cold-start docs by slice:**
  - `archlang context --level starter`: **3,128 bytes** (59 lines) — ~98% smaller than full `context`
  - `archlang context --section spec`: **30,226 bytes** (241 lines)
  - `archlang context --section workflow`: **35,465 bytes** (477 lines)
  - `archlang context --section cli`: **38,225 bytes** (149 lines)
  - `archlang context --section errors`: **79,482 bytes** (294 lines) — replaceable per-code via `archlang explain <CODE> --json` (~500–1,500 B per lookup)
- **Response-size narrowing (CLI-only):**
  - `describe --select <keys> --room <ids> --zone <paths> --level <n>` bounds JSON output on multi-room/multi-storey plans; MCP `describe` returns the entire object every call.
  - `validate --stage <stage>` and `--code` / `--severity` bound diagnostic noise during incremental authoring; MCP `validate` lacks `--stage`, `--code`, and `--severity`.
  - File-based `compile -o out.svg --json` writes the SVG to disk instead of returning the full SVG string inside a JSON tool response (which MCP `compile` must inline into context).

---

## 4. External Dependencies & Runtime Constraints

*(Sources: cached `@chanmeng666/archlang/package.json`, `archlang://capabilities`, `explain E_PNG_DEPENDENCY`, `explain W_CJK_FONT_MISSING`, `dist/cli.js`, and empirical sandbox execution)*

### Runtime & Package Dependencies
- **Node.js:** `engines.node >= "18"` (`package.json`). Tested locally on Node `v26.14.0`.
- **Core runtime dependencies:** **Zero** (`package.json` lists no `dependencies`). `svg`, `dxf`, `txt`, and `json` outputs are pure JS with zero external dependencies.
- **Optional dependencies (`package.json` `optionalDependencies`):**
  1. `@resvg/resvg-js` (`2.6.2`) — native Rust/N-API SVG rasterizer needed for `-f png` and `archlang preview` (without `--ascii`). Missing it raises `E_PNG_DEPENDENCY`.
  2. `pdfkit` (`^0.20.2`) — needed for `-f pdf`. Missing it also triggers `E_PNG_DEPENDENCY` (`explain E_PNG_DEPENDENCY`, `dist/cli.js`).
  3. `@chanmeng666/archlang-font-cjk` (`1.0.0`) — optional embedded CJK font package for PDF/PNG text. When absent (e.g., `npm install --omit=optional`), PDF/PNG still render with bundled Roboto, emit `W_CJK_FONT_MISSING`, and render CJK glyphs as empty boxes.
- **`--install` & npm behavior:** npm v7+ installs `optionalDependencies` by default, so `npx -y @chanmeng666/archlang` cached `@resvg/resvg-js`, `pdfkit`, and `@chanmeng666/archlang-font-cjk` alongside `@chanmeng666/archlang`. If omitted, `compile` and `preview` support `--install` to auto-install missing `pdfkit` or `@resvg/resvg-js` via `runWithInstall` (`dist/cli.js`).

### Sandbox & Offline Execution Observations (Local Environment)
- **Empirical test:** Running `npx -y @chanmeng666/archlang --version` inside the network-isolated sandbox hung awaiting registry access, and `npx --offline -y @chanmeng666/archlang --version` failed with `ENOTCACHED` (`npm error code ENOTCACHED`).
- **Resolution:** Running `npx -y @chanmeng666/archlang --version` once with `BypassSandbox: true` populated `~/.npm/_npx/<hash>/node_modules/@chanmeng666/archlang` (including all three optional dependencies). Afterward, invoking the cached entrypoint directly (`node ~/.npm/_npx/<hash>/node_modules/@chanmeng666/archlang/dist/cli.js ...`) ran completely offline **inside the sandbox** (`BypassSandbox: false`) and empirically succeeded for `new`, `compile -f svg`, `compile -f dxf`, `compile -f pdf`, and `preview` (PNG).
- **Hosted MCP fallback caveat:** Because `.agents/plugins/archlang/mcp_config.json` points to `https://mcp.archlang.uk/mcp`, MCP calls require outbound network access (not usable inside a strict network-isolated sandbox) and cannot produce `png`, `pdf`, `dxf`, or multi-file `import`s; local CLI (installed globally/devDependency or invoked via cached `dist/cli.js`) is required for offline work, exports (`pdf`/`dxf`/`png`), `impact --lock`, and `--stage`/`--select` workflows.
