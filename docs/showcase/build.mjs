#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const EXAMPLES_DIR = path.join(__dirname, 'examples');
const OUT_HTML = path.join(__dirname, 'index.html');
const TMP_DIR = '/tmp/archlang-showcase-build';

fs.rmSync(TMP_DIR, { recursive: true, force: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

let svgCounter = 0;

function runArch(args) {
  return execFileSync('archlang', args, {
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
}

function runArchAllowExit(args) {
  try {
    const stdout = execFileSync('archlang', args, {
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { exitCode: 0, stdout };
  } catch (err) {
    return {
      exitCode: err.status ?? 1,
      stdout: err.stdout ? String(err.stdout) : '',
      stderr: err.stderr ? String(err.stderr) : '',
    };
  }
}

function validateStrict(filePath) {
  const raw = runArch(['validate', filePath, '--strict', '--json']);
  const parsed = JSON.parse(raw);
  if (!parsed.ok) {
    throw new Error(`Strict validation failed for ${filePath}: ${parsed.summary}`);
  }
  return parsed;
}

function describePlan(filePath, extraArgs = []) {
  const raw = runArch([
    'describe',
    filePath,
    '--select',
    'rooms,totals,levels,zones,site,sheet,caption,vertical,doors,windows',
    '--json',
    ...extraArgs,
  ]);
  return JSON.parse(raw);
}

function linkPlan(filePath) {
  const raw = runArch(['link', filePath, '--json']);
  return JSON.parse(raw).url;
}

function compileSvg(filePath, extraArgs = [], downloadName = 'plan.svg') {
  svgCounter += 1;
  const prefix = `sc${svgCounter}`;
  const outPath = path.join(TMP_DIR, `${prefix}.svg`);
  runArch([
    'compile',
    filePath,
    '-o',
    outPath,
    '--accessible',
    '--acc-id-prefix',
    prefix,
    '--quiet',
    ...extraArgs,
  ]);
  const buf = fs.readFileSync(outPath);
  return {
    kind: 'image',
    mime: 'image/svg+xml',
    dataUri: `data:image/svg+xml;base64,${buf.toString('base64')}`,
    bytes: buf.length,
    downloadName,
  };
}

function compileReviewPng(filePath, downloadName = 'review.png') {
  svgCounter += 1;
  const outPath = path.join(TMP_DIR, `review-${svgCounter}.png`);
  runArch(['preview', filePath, '--review', '-o', outPath, '--quiet']);
  const buf = fs.readFileSync(outPath);
  return {
    kind: 'image',
    mime: 'image/png',
    dataUri: `data:image/png;base64,${buf.toString('base64')}`,
    bytes: buf.length,
    downloadName,
  };
}

function compileText(filePath, cols = 82) {
  return runArch(['compile', filePath, '-f', 'txt', '--cols', String(cols), '-o', '-']);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInlineCode(str) {
  return escapeHtml(str).replace(/`([^`]+)`/g, '<code>$1</code>');
}

const KEYWORDS = new Set([
  'plan', 'units', 'grid', 'north', 'site', 'paper', 'scale', 'dims', 'auto', 'all',
  'schedule', 'rooms', 'openings', 'legend', 'section', 'look', 'notes', 'title',
  'let', 'set', 'for', 'in', 'if', 'else', 'component', 'place', 'as', 'mirror', 'rotate',
  'level', 'zone', 'axes', 'room', 'wall', 'walls', 'from', 'door', 'window', 'opening',
  'furniture', 'stair', 'flight', 'landing', 'void', 'outdoor', 'fence', 'roof', 'column',
  'dim', 'radius', 'diameter', 'keep', 'min', 'clear', 'equal', 'width', 'depth', 'stacked',
  'on', 'levels', 'uses', 'floor', 'material', 'status', 'between', 'around', 'against',
  'anchor', 'flush', 'inset', 'swing', 'into', 'inward', 'outward', 'slide', 'open',
  'hinge', 'facing', 'polygon', 'circle', 'arc', 'cw', 'ccw', 'major', 'close',
  'right-of', 'left-of', 'below', 'above', 'at', 'size', 'offset', 'label', 'center',
  'start', 'end', 'segment', 'rail', 'dir', 'up', 'down', 'theme', 'style', 'street',
  'hemisphere', 'boundary', 'overhang', 'picket', 'panel', 'post',
  'hinged', 'sliding', 'barn', 'bifold', 'pocket', 'garage', 'double', 'glazed_sliding',
  'fixed', 'casement', 'tilt', 'tilt_turn', 'existing', 'demolish', 'new',
  'poche', 'concrete', 'brick', 'insulation', 'tile', 'timber', 'stone', 'deck', 'lawn',
  'water', 'patio', 'planting', 'landscape', 'portrait'
]);

function highlightArch(source) {
  const tokenRe = /(#[^\n]*)|("(?:[^"\\]|\\.)*")|(\bid=[A-Za-z_][A-Za-z0-9_]*)|(\b\d+(?:\.\d+)?(?:mm|cm|m|ft|in)?\b)|(\b[A-Za-z_][A-Za-z0-9_-]*\b)/g;
  let out = '';
  let lastIndex = 0;
  for (const match of source.matchAll(tokenRe)) {
    const idx = match.index;
    if (idx > lastIndex) {
      out += escapeHtml(source.slice(lastIndex, idx));
    }
    const [full, comment, str, idAttr, num, word] = match;
    if (comment) {
      out += `<span class="tok-comment">${escapeHtml(comment)}</span>`;
    } else if (str) {
      const highlightedStr = escapeHtml(str).replace(/\{([^}]+)\}/g, '<span class="tok-interp">{$1}</span>');
      out += `<span class="tok-string">${highlightedStr}</span>`;
    } else if (idAttr) {
      const [, idVal] = idAttr.split('=');
      out += `<span class="tok-attr">id=</span><span class="tok-id">${escapeHtml(idVal)}</span>`;
    } else if (num) {
      out += `<span class="tok-number">${escapeHtml(num)}</span>`;
    } else if (word) {
      if (KEYWORDS.has(word)) {
        out += `<span class="tok-kw">${escapeHtml(word)}</span>`;
      } else if (/^[A-Z][A-Z0-9_]*$/.test(word)) {
        out += `<span class="tok-const">${escapeHtml(word)}</span>`;
      } else {
        out += escapeHtml(word);
      }
    } else {
      out += escapeHtml(full);
    }
    lastIndex = idx + full.length;
  }
  if (lastIndex < source.length) {
    out += escapeHtml(source.slice(lastIndex));
  }
  return out;
}

function examplePath(name) {
  return path.join(EXAMPLES_DIR, name);
}

function readSource(name) {
  return fs.readFileSync(examplePath(name), 'utf8').trimEnd();
}

function formatDescribeFacts(desc) {
  const formatUses = (u) => (Array.isArray(u) ? (u.length ? u.join(', ') : '—') : (u || '—'));
  const rawRooms =
    desc.levels && desc.levels.length > 1
      ? desc.levels.flatMap((lvl) =>
          (lvl.rooms ?? []).map((r) => ({
            ...r,
            id: `L${lvl.level}.${r.id}`,
          }))
        )
      : (desc.rooms ?? []);
  const rooms = rawRooms.map((r) => ({
    id: r.id,
    label: r.label || r.id,
    uses: formatUses(r.uses),
    area_m2: r.area_m2,
    net_area_m2: r.net_area_m2,
  }));
  return {
    caption: desc.caption || '',
    totals: desc.totals || {},
    rooms,
    levels: desc.levels || null,
    zones: desc.zones || null,
    site: desc.site || null,
    sheet: desc.sheet || null,
    keeps: desc.keeps || null,
    vertical: desc.vertical || null,
  };
}

// =============================================================================
// Compile & verify all 7 showcase chapters
// =============================================================================
console.log('Compiling & validating ArchLang showcase examples...');

const archVersion = runArch(['--version']).trim();

// 01 — Relational Room Graph & Parametric Impact
const f01 = examplePath('01-relational-flat.arch');
const f01b = examplePath('01b-relational-flat-resized.arch');
const v01 = validateStrict(f01);
const v01b = validateStrict(f01b);
const d01 = describePlan(f01);
const d01b = describePlan(f01b);
const impact01 = JSON.parse(
  runArch([
    'impact',
    f01,
    '--set',
    'BATH_H=2200',
    '--lock',
    'studio,studio_bed,studio_sofa,studio_table,k_fridge,k_sink,k_counter,k_stove,k_washer',
    '--json',
  ])
);

// 02 — Openings Catalogue, Wall Materials & Renovation Phasing
const f02 = examplePath('02-openings-materials-renovation.arch');
const v02 = validateStrict(f02);
const d02 = describePlan(f02);

// 03 — Curved Walls, Organic Rooms & Site Landscape
const f03 = examplePath('03-curves-and-site.arch');
const v03 = validateStrict(f03);
const d03 = describePlan(f03);

// 04 — Parametric Scripting, Loops & Mirrored Components
const f04 = examplePath('04-parametric-components.arch');
const v04 = validateStrict(f04);
const d04 = describePlan(f04);

// 05 — Multi-Storey Townhouse, Vertical Circulation & Axes
const f05 = examplePath('05-two-storey-townhouse.arch');
const v05 = validateStrict(f05);
const d05 = describePlan(f05);
const totalRooms05 = d05.levels?.reduce((sum, lvl) => sum + (lvl.rooms?.length ?? 0), 0) ?? d05.rooms.length;
const totalNet05 = d05.levels?.reduce((sum, lvl) => sum + (lvl.totals?.net_floor_area_m2 ?? 0), 0) ?? d05.totals.net_floor_area_m2;

// 06 — Drafting Sheets, Themes, Circulation & Quantity Takeoff
const f06 = examplePath('06-themes-and-sheets.arch');
const v06 = validateStrict(f06);
const d06 = describePlan(f06);
const takeoff06Md = runArch(['takeoff', f06, '--format', 'md']);

// 07 — Agent-Native QA Loop (validate --strict, preview --review, fix, repair)
const f07a = examplePath('07a-flawed-draft.arch');
const f07b = examplePath('07b-repaired-clean.arch');
const v07aRes = runArchAllowExit(['validate', f07a, '--strict', '--json']);
const v07a = JSON.parse(v07aRes.stdout);
const fix07a = JSON.parse(runArch(['fix', f07a, '--dry-run', '--json']));
const repair07a = JSON.parse(runArch(['repair', f07a, '--json']));
const v07b = validateStrict(f07b);
const d07b = describePlan(f07b);

const chapters = [
  {
    id: 'ch-01',
    num: '01',
    title: 'Relational Room Graph & Parametric Impact',
    tagline: 'Author rooms by relation instead of raw coordinates; preview parametric edits with zero-write lock verification.',
    pills: ['right-of / below', 'walls from rooms', 'anchor ... flush', 'keep invariants', 'impact --lock'],
    explanation:
      'Instead of hand-calculating wall segments and thicknesses, rooms declare relative positions (`right-of`, `below`) driven by `let` variables. `walls from rooms` automatically derives the 200 mm exterior shell and 100 mm interior partitions. Furniture attaches to inner wall faces with `flush`, and `archlang impact --set BATH_H=2200 --lock ...` proves all 9 living/kitchen elements stay untouched when the bathroom shrinks.',
    callouts: [
      'Relational sizing: changing `BATH_H` from `2600` to `2200` automatically shifts `hall` (`HALL_H = TOTAL_H - BATH_H`) and re-centers `d_bath` without touching coordinates.',
      'Closed-form anchors: `anchor bottom-right flush` measures from the inner wall face rather than the centerline.',
      'Hard invariants: `keep min clear studio 3500`, `keep min clear bath 1800`, and `keep equal width bath hall` stay green across edits.',
    ],
    metrics: [
      { label: 'Rooms', value: String(d01.rooms.length) },
      { label: 'Net Floor', value: `${d01.totals.net_floor_area_m2.toFixed(2)} m²` },
      { label: 'Centreline GIA', value: `${d01.totals.floor_area_m2.toFixed(2)} m²` },
      { label: 'Strict Gate', value: `✓ ${v01.summary}` },
    ],
    sources: [
      { label: '01-relational-flat.arch', code: readSource('01-relational-flat.arch'), playgroundUrl: linkPlan(f01) },
      { label: '01b-resized (BATH_H=2200)', code: readSource('01b-relational-flat-resized.arch'), playgroundUrl: linkPlan(f01b) },
    ],
    facts: formatDescribeFacts(d01),
    views: [
      {
        id: 'baseline',
        label: 'Baseline (BATH_H = 2600)',
        ...compileSvg(f01, [], '01-relational-flat.svg'),
        caption: `Baseline studio flat — Bathroom 2600 mm deep, Entrance Hall 2600 mm deep (${d01.totals.net_floor_area_m2.toFixed(2)} m² net).`,
      },
      {
        id: 'resized',
        label: 'Resized (BATH_H = 2200)',
        ...compileSvg(f01b, [], '01b-relational-flat-resized.svg'),
        caption: `Parametric resize — Bathroom 2200 mm deep, Hall expands to 3000 mm; all ${impact01.locked?.length ?? 9} locked living/kitchen elements unchanged.`,
      },
      {
        id: 'impact',
        label: 'Impact JSON (--lock)',
        kind: 'code',
        language: 'json',
        text: JSON.stringify(
          {
            command: 'archlang impact 01-relational-flat.arch --set BATH_H=2200 --lock studio,studio_bed,...',
            ok: impact01.ok,
            locks_held: impact01.locks_held ?? true,
            changed_count: impact01.changed?.length ?? 0,
            changed: impact01.changed,
            keeps: impact01.keeps,
          },
          null,
          2
        ),
        caption: 'Zero-write blast-radius report proving studio geometry and all `keep` invariants hold.',
      },
    ],
  },
  {
    id: 'ch-02',
    num: '02',
    title: 'Openings Catalogue, Wall Materials & Renovation Phasing',
    tagline: 'Seven door mechanisms, four window types, heterogeneous masonry/insulation hatches, and existing/demolish/new phasing.',
    pills: ['double / pocket / bifold / barn / garage', 'casement / sliding / tilt_turn / fixed', 'material brick / concrete / insulation / tile', 'status demolish / new'],
    explanation:
      'Every opening kind in ArchLang carries both distinct CAD symbology and domain-specific lint physics: `pocket` doors verify clear wall run (`W_POCKET_RUN`), `double` doors enforce dual-leaf width, `glazed_sliding` doors render track glazing, and `garage` doors check 5.0 m parking bay depth. Walls carry material poché hatches (`brick`, `concrete`, `insulation`, `tile`, `poche`) and renovation statuses (`demolish` dashed vs. `new` solid).',
    callouts: [
      'Door varieties shown: `double` (`D01`), `pocket` (`D02`), `hinged` (`D03`), `bifold` (`D04`), `barn` (`D05`), `glazed_sliding` (`D06`), and `garage` (`D07`).',
      'Window varieties shown: `casement` (`W01`), `fixed` (`W02`), `sliding` (`W03`), and `tilt_turn` (`W04`).',
      '`schedule openings` auto-tags every door (`D01–D07`) and window (`W01–W04`) and tabulates width, kind, and handing.',
    ],
    metrics: [
      { label: 'Rooms', value: String(d02.rooms.length) },
      { label: 'Doors / Windows', value: `${d02.doors.length} / ${d02.windows.length}` },
      { label: 'Net Floor', value: `${d02.totals.net_floor_area_m2.toFixed(2)} m²` },
      { label: 'Strict Gate', value: `✓ ${v02.summary}` },
    ],
    sources: [
      { label: '02-openings-materials-renovation.arch', code: readSource('02-openings-materials-renovation.arch'), playgroundUrl: linkPlan(f02) },
    ],
    facts: formatDescribeFacts(d02),
    views: [
      {
        id: 'sheet',
        label: 'Compiled Sheet (A3 1:100)',
        ...compileSvg(f02, [], '02-openings-materials-renovation.svg'),
        caption: 'Full openings, materials, floor hatches, and renovation phasing compiled to A3 1:100.',
      },
      {
        id: 'openings-table',
        label: 'Tagged Openings & Quantities',
        kind: 'code',
        language: 'markdown',
        text: runArch(['takeoff', f02, '--format', 'md']),
        caption: 'Deterministic bill of quantities generated by `archlang takeoff`.',
      },
    ],
  },
  {
    id: 'ch-03',
    num: '03',
    title: 'Curved Walls, Organic Rooms & Site Landscape',
    tagline: 'True circular arc walls, polygonal & circular rooms, derived R/φ dimensions, roof eaves, fences, and outdoor zones.',
    pills: ['arc ... radius ... cw', 'room polygon (arc)', 'room circle', 'dim radius / diameter', 'site + fence + roof + outdoor'],
    explanation:
      'ArchLang goes beyond orthogonal boxes with exact circular-arc wall segments (`arc (x,y) radius <mm> cw`), matching curved `room polygon` definitions, and circular rooms (`room circle`) whose exact πR² floor area is computed analytically. Site context includes the lot `boundary`, `street` orientation, `fence picket`, `roof polygon` eaves, and `outdoor` surfaces (`deck`, `water`, `lawn`, `planting`).',
    callouts: [
      'Derived curve callouts: `dim radius w_shell segment 1` emits `R3200` and `dim diameter rotunda` emits `φ4200`.',
      'Exact curved area: `Curved Gallery` integrates the circular arc (`39.82 m²` centreline / `37.00 m²` net); `Conservatory` computes exact circle area (`13.85 m²`).',
      'Outdoor zones (`Connecting Timber Deck`, `Reflecting Pool`, `South Lawn`, `Planting Bed`) render hatched ground layers without inflating indoor floor totals.',
    ],
    metrics: [
      { label: 'Indoor Rooms', value: String(d03.rooms.length) },
      { label: 'Net Indoor', value: `${d03.totals.net_floor_area_m2.toFixed(2)} m²` },
      { label: 'Outdoor Area', value: `${(d03.totals.outdoor_area_m2 ?? 0).toFixed(2)} m²` },
      { label: 'Strict Gate', value: `✓ ${v03.summary}` },
    ],
    sources: [
      { label: '03-curves-and-site.arch', code: readSource('03-curves-and-site.arch'), playgroundUrl: linkPlan(f03) },
    ],
    facts: formatDescribeFacts(d03),
    views: [
      {
        id: 'site-svg',
        label: 'Site & Curved Pavilion (A2 1:100)',
        ...compileSvg(f03, [], '03-curves-and-site.svg'),
        caption: 'Curved masonry gallery (R=3200), circular conservatory (φ=4200), roof eaves, picket fence, and outdoor zones.',
      },
      {
        id: 'txt',
        label: 'Terminal Preview (-f txt)',
        kind: 'code',
        language: 'text',
        text: compileText(f03, 84),
        caption: 'Zero-dependency Unicode ASCII plan generated by `archlang compile -f txt`.',
      },
    ],
  },
  {
    id: 'ch-04',
    num: '04',
    title: 'Parametric Scripting, Loops & Mirrored Components',
    tagline: 'Author reusable building modules once in local (0,0) coordinates, then instantiate and mirror them with full physical reflection.',
    pills: ['component + place', 'mirror x', 'for i in 0..N', 'if / let fn()', 'set window(...)'],
    explanation:
      'Every ArchLang script evaluates at compile time with pure `let` value functions, array indexing (`bay_labels[i]`), `for` loops, `if` conditionals, and scoped `set` defaults. Reusable `component studio_wing(wing_name)` blocks are authored once at `(0,0)` and placed twice via `place ... as west` and `place ... as east ... mirror x`, automatically reflecting door swings, WC fixtures, and workstation bays into namespaced `west.*` and `east.*` elements.',
    callouts: [
      'True physical mirror: `mirror x` flips `East Wing` door swings (`d_wc`, `d_arch`), fixtures, and desk order cleanly while preserving legible labels.',
      'Dotted addressing: the parent lobby connects straight onto `west.shell` and `east.shell` without coordinate duplication.',
      'Compile-time scripting: `for c in 0..3` + `if c != 1` generates the structural colonnade `column`s; `area_m2(LOBBY_W, LOBBY_H)` interpolates into `"Lobby (10.1 m2)"`.',
    ],
    metrics: [
      { label: 'Rooms', value: String(d04.rooms.length) },
      { label: 'Net Floor', value: `${d04.totals.net_floor_area_m2.toFixed(2)} m²` },
      { label: 'Zones / Instances', value: String(d04.zones?.length ?? 0) },
      { label: 'Strict Gate', value: `✓ ${v04.summary}` },
    ],
    sources: [
      { label: '04-parametric-components.arch', code: readSource('04-parametric-components.arch'), playgroundUrl: linkPlan(f04) },
    ],
    facts: formatDescribeFacts(d04),
    views: [
      {
        id: 'default',
        label: 'Twin-Wing Pavilion (A3 1:100)',
        ...compileSvg(f04, [], '04-parametric-components.svg'),
        caption: 'West Wing and mirrored East Wing joined by a colonnaded entry lobby.',
      },
      {
        id: 'blueprint',
        label: 'Blueprint Theme',
        ...compileSvg(f04, ['--theme', 'blueprint'], '04-parametric-components.blueprint.svg'),
        caption: 'Identical parametric geometry rendered with `--theme blueprint`.',
      },
    ],
  },
  {
    id: 'ch-05',
    num: '05',
    title: 'Multi-Storey Townhouse, Vertical Circulation & Axes',
    tagline: 'Stacked floor levels, turning stair + upper stairwell void, structural positioning axes, zoned schedules, and keep stacked invariants.',
    pills: ['level 0 / level 1', 'turning stair + void', 'axes { x at ... y at ... }', 'zone subtotals', 'keep stacked'],
    explanation:
      'Multi-storey buildings wrap each floor in `level <n> "<Name>" height 2700 { ... }`, automatically splitting outputs into `.L0` and `.L1` sheets while keeping shared `axes`, `site`, `component` definitions, and `keep stacked main_stair on levels 0 1` at the plan root. Turning `stair` blocks compose `flight + landing + flight` runs, paired with an upper-storey `void` with `rail top left right` and an L-shaped polygonal `Landing`.',
    callouts: [
      'Vertical shaft continuity: `main_stair` (`dir up` on Level 0, `dir down` on Level 1) passes `keep stacked` with `0 mm` residual.',
      'Zone-grouped schedules: `zone` blocks (`service_ground`, `day_living`, `upper_service`, `sleeping`) emit per-zone area subtotals on each sheet.',
      'Mirrored suites: Level 1 reuses `component sleep_bay(bed_w)` for `Bedroom 1` (`1500` bed) and mirrored `Bedroom 2` (`1000` bed).',
    ],
    metrics: [
      { label: 'Storeys', value: String(d05.levels?.length ?? 2) },
      { label: 'Total Rooms', value: String(totalRooms05) },
      { label: 'Net Floor (All)', value: `${totalNet05.toFixed(2)} m²` },
      { label: 'Strict Gate', value: `✓ ${v05.summary}` },
    ],
    sources: [
      { label: '05-two-storey-townhouse.arch', code: readSource('05-two-storey-townhouse.arch'), playgroundUrl: linkPlan(f05) },
    ],
    facts: formatDescribeFacts(d05),
    views: [
      {
        id: 'level-0',
        label: 'Level 0 — Ground Floor',
        ...compileSvg(f05, ['--level', '0'], '05-two-storey-townhouse.L0.svg'),
        caption: 'Ground floor (0.00 m datum): Entrance Hall, Cloakroom WC, Kitchen, Living / Dining, turning stair up, and Rear Patio.',
      },
      {
        id: 'level-1',
        label: 'Level 1 — First Floor',
        ...compileSvg(f05, ['--level', '1'], '05-two-storey-townhouse.L1.svg'),
        caption: 'First floor (+2.70 m datum): Stairwell void with balustrade, L-shaped Landing, Family Bathroom, Storage, and mirrored Bedroom suites.',
      },
      {
        id: 'vertical-json',
        label: 'Levels, Zones & Vertical JSON',
        kind: 'code',
        language: 'json',
        text: JSON.stringify(
          {
            levels: d05.levels,
            vertical: d05.vertical,
            keeps: v05.keeps,
            totals: d05.totals,
          },
          null,
          2
        ),
        caption: 'Semantic multi-storey facts from `archlang describe --json`.',
      },
    ],
  },
  {
    id: 'ch-06',
    num: '06',
    title: 'Drafting Sheets, 6 Themes, Circulation & Quantity Takeoff',
    tagline: 'Compile the exact same source file across 6 built-in themes, circulation path overlays, terminal ASCII, and CSV/MD takeoffs.',
    pills: ['default / presentation / rendered', 'blueprint / dark / mono', '--overlay circulation', 'section A + title + legend', 'takeoff --format md'],
    explanation:
      'Because ArchLang separates semantic geometry from presentation, a single `.arch` source renders to architectural CAD sheets, client-ready colored presentation/rendered themes, classic white-on-blue `blueprint`, dark mode, or high-contrast `mono` — plus `--overlay circulation` to trace room-to-room walkability, `-f txt` for terminal previews, and `archlang takeoff` for deterministic material & fixture quantities.',
    callouts: [
      'Complete drafting sheet: `paper A2 landscape`, `scale 1:50`, `dims auto all`, `section A`, `schedule rooms`, `schedule openings`, `legend all`, `notes`, and `title`.',
      'Open-plan composition: `walls from rooms { open between living and kitchen width 2200 }` creates cased interior openings in the access graph.',
      'Zero-drift derivatives: every theme, circulation overlay, ASCII diagram, and takeoff row derives from the single validated model.',
    ],
    metrics: [
      { label: 'Rooms', value: String(d06.rooms.length) },
      { label: 'Net Floor', value: `${d06.totals.net_floor_area_m2.toFixed(2)} m²` },
      { label: 'Sheet', value: `${d06.sheet?.paper ?? 'A2'} 1:${d06.sheet?.scale ?? 50}` },
      { label: 'Strict Gate', value: `✓ ${v06.summary}` },
    ],
    sources: [
      { label: '06-themes-and-sheets.arch', code: readSource('06-themes-and-sheets.arch'), playgroundUrl: linkPlan(f06) },
    ],
    facts: formatDescribeFacts(d06),
    views: [
      { id: 'theme-default', label: 'Default', ...compileSvg(f06, [], '06-courtyard-cottage.default.svg'), caption: 'Built-in architectural drafting theme (default).' },
      { id: 'theme-presentation', label: 'Presentation', ...compileSvg(f06, ['--theme', 'presentation'], '06-courtyard-cottage.presentation.svg'), caption: '`--theme presentation` — warm client-facing fills and muted line weights.' },
      { id: 'theme-rendered', label: 'Rendered', ...compileSvg(f06, ['--theme', 'rendered'], '06-courtyard-cottage.rendered.svg'), caption: '`--theme rendered` — material-tinted fixtures, wood tones, and soft floor shading.' },
      { id: 'theme-blueprint', label: 'Blueprint', ...compileSvg(f06, ['--theme', 'blueprint'], '06-courtyard-cottage.blueprint.svg'), caption: '`--theme blueprint` — classic cyanotype drafting sheet.' },
      { id: 'theme-dark', label: 'Dark', ...compileSvg(f06, ['--theme', 'dark'], '06-courtyard-cottage.dark.svg'), caption: '`--theme dark` — dark-canvas CAD aesthetic.' },
      { id: 'theme-mono', label: 'Mono', ...compileSvg(f06, ['--theme', 'mono'], '06-courtyard-cottage.mono.svg'), caption: '`--theme mono` — pure monochrome plot output.' },
      { id: 'overlay-circ', label: 'Circulation Overlay', ...compileSvg(f06, ['--overlay', 'circulation'], '06-courtyard-cottage.circulation.svg'), caption: '`--overlay circulation` — plots entrance-to-room walk paths and bottleneck clearances.' },
      { id: 'txt', label: 'Unicode TXT', kind: 'code', language: 'text', text: compileText(f06, 78), caption: '`archlang compile -f txt` — zero-dependency terminal floor plan.' },
      { id: 'takeoff', label: 'Takeoff (MD)', kind: 'code', language: 'markdown', text: takeoff06Md, caption: '`archlang takeoff --format md` — wall lengths, areas, openings, and fixture counts.' },
    ],
  },
  {
    id: 'ch-07',
    num: '07',
    title: 'Agent-Native QA Loop: Strict Lint, Review Sheet, Fix & Repair',
    tagline: 'Deterministic machine diagnostics, visual red-ringed QA close-ups, syntactic `fix` diffs, and geometric `repair` logs.',
    pills: ['validate --strict', 'preview --review', 'archlang fix', 'archlang repair', '0 warnings sign-off'],
    explanation:
      'ArchLang closes the loop for AI coding agents without guesswork. On a flawed draft (`07a`), `validate --strict` flags `W_ALIAS_MATCH`, `W_DOOR_OFF_WALL`, `W_FURNITURE_WALL_COLLISION`, `W_KEEP_VIOLATED`, and `W_NO_ENTRANCE`; `preview --review` renders numbered red callout rings, the access graph, and 1 m = 250 zoomed crops; `archlang fix` patches machine-applicable text edits; and `archlang repair` shifts colliding furniture out of walls before final strict sign-off (`07b`).',
    callouts: [
      'Visual QA sheet (`preview --review`): rings every offending element (`#1 W_ALIAS_MATCH`, `#2 W_DOOR_OFF_WALL`, `#3 W_FURNITURE_WALL_COLLISION`) and renders 1 m = 250 close-up crops.',
      'Syntactic `archlang fix`: automatically inserts `uses entry` on `"Foyer"` (`passes: 1`, unified diff emitted).',
      'Geometric `archlang repair`: automatically shifts `liv_bed` from `(5400, 1200)` to `(5200, 1200)` clear of the exterior wall.',
    ],
    metrics: [
      { label: 'Draft Findings', value: `${v07a.diagnostics.length} warnings` },
      { label: 'Auto-Fix / Repair', value: `${fix07a.applied.length} fix · ${repair07a.changes.length} move` },
      { label: 'Clean Net Floor', value: `${d07b.totals.net_floor_area_m2.toFixed(2)} m²` },
      { label: 'Clean Gate', value: `✓ ${v07b.summary}` },
    ],
    sources: [
      { label: '07a-flawed-draft.arch', code: readSource('07a-flawed-draft.arch'), playgroundUrl: linkPlan(f07a) },
      { label: '07b-repaired-clean.arch', code: readSource('07b-repaired-clean.arch'), playgroundUrl: linkPlan(f07b) },
    ],
    facts: formatDescribeFacts(d07b),
    views: [
      {
        id: 'review-png',
        label: 'Review QA Sheet (Flawed Draft)',
        ...compileReviewPng(f07a, '07a-review-sheet.png'),
        caption: '`archlang preview --review` — numbered red callouts, access graph dots, diagnostic list, and zoomed close-ups.',
      },
      {
        id: 'clean-svg',
        label: 'Clean Repaired Plan (07b)',
        ...compileSvg(f07b, [], '07b-repaired-clean.svg'),
        caption: 'After `fix`, `repair`, and widening `living` to satisfy `keep min clear living 4600`: `validate --strict` exits 0 (`no warnings`).',
      },
      {
        id: 'qa-json',
        label: 'Diagnostics, Fix Diff & Repair Log',
        kind: 'code',
        language: 'json',
        text: JSON.stringify(
          {
            validate_strict_07a: {
              exit_code: v07aRes.exitCode,
              summary: v07a.summary,
              codes: v07a.diagnostics.map((d) => ({ code: d.code, line: d.line, message: d.message })),
            },
            archlang_fix_dry_run: {
              passes: fix07a.passes,
              applied: fix07a.applied,
              diff: fix07a.diff,
            },
            archlang_repair: {
              changed: repair07a.changed,
              changes: repair07a.changes,
            },
            validate_strict_07b: {
              ok: v07b.ok,
              summary: v07b.summary,
              keeps: v07b.keeps,
            },
          },
          null,
          2
        ),
        caption: 'Machine-readable output from `validate --strict`, `fix --dry-run`, and `repair`.',
      },
    ],
  },
];

// =============================================================================
// Build self-contained HTML
// =============================================================================
const PAYLOAD = JSON.stringify(
  chapters.map((ch) => ({
    id: ch.id,
    views: ch.views.map((v) =>
      v.kind === 'image'
        ? { id: v.id, label: v.label, kind: v.kind, dataUri: v.dataUri, caption: v.caption, downloadName: v.downloadName }
        : { id: v.id, label: v.label, kind: v.kind, text: v.text, caption: v.caption }
    ),
    sources: ch.sources.map((s) => ({ label: s.label, code: s.code, playgroundUrl: s.playgroundUrl })),
  }))
).replace(/</g, '\\u003c');

function renderChapterHtml(ch) {
  const firstView = ch.views[0];
  const firstSrc = ch.sources[0];
  const viewTabsHtml = ch.views
    .map(
      (v, idx) =>
        `<button type="button" class="seg-btn${idx === 0 ? ' is-active' : ''}" data-action="select-view" data-ch="${ch.id}" data-view="${v.id}" aria-pressed="${idx === 0 ? 'true' : 'false'}">${escapeHtml(v.label)}</button>`
    )
    .join('');

  const srcTabsHtml =
    ch.sources.length > 1
      ? `<div class="src-tabs" role="group" aria-label="Source files">${ch.sources
          .map(
            (s, idx) =>
              `<button type="button" class="src-tab${idx === 0 ? ' is-active' : ''}" data-action="select-src" data-ch="${ch.id}" data-src-idx="${idx}" aria-pressed="${idx === 0 ? 'true' : 'false'}">${escapeHtml(s.label)}</button>`
          )
          .join('')}</div>`
      : `<span class="src-filename">${escapeHtml(firstSrc.label)}</span>`;

  const codeBlocksHtml = ch.sources
    .map(
      (s, idx) =>
        `<pre class="code-pre${idx === 0 ? '' : ' is-hidden'}" data-src-panel="${idx}"><code>${highlightArch(s.code)}</code></pre>`
    )
    .join('');

  const factsRows = ch.facts.rooms
    .map(
      (r) =>
        `<tr><td><code>${escapeHtml(r.id)}</code></td><td>${escapeHtml(r.label)}</td><td>${escapeHtml(r.uses)}</td><td class="num">${r.area_m2.toFixed(2)}</td><td class="num">${r.net_area_m2.toFixed(2)}</td></tr>`
    )
    .join('');

  return `
  <section class="chapter" id="${ch.id}" aria-labelledby="${ch.id}-heading">
    <header class="chapter-header">
      <div class="chapter-title-row">
        <span class="chapter-num">${escapeHtml(ch.num)}</span>
        <div>
          <h2 id="${ch.id}-heading">${escapeHtml(ch.title)}</h2>
          <p class="chapter-tagline">${escapeHtml(ch.tagline)}</p>
        </div>
      </div>
      <div class="pill-row">
        ${ch.pills.map((p) => `<span class="pill">${escapeHtml(p)}</span>`).join('')}
      </div>
      <div class="metrics-strip">
        ${ch.metrics
          .map(
            (m) =>
              `<div class="metric"><span class="metric-label">${escapeHtml(m.label)}</span><span class="metric-value">${escapeHtml(m.value)}</span></div>`
          )
          .join('')}
      </div>
    </header>

    <div class="chapter-grid">
      <div class="code-pane">
        <div class="prose-box">
          <p>${formatInlineCode(ch.explanation)}</p>
          <ul>
            ${ch.callouts.map((c) => `<li>${formatInlineCode(c)}</li>`).join('')}
          </ul>
        </div>
        <div class="code-card">
          <div class="code-toolbar">
            ${srcTabsHtml}
            <div class="code-actions">
              <button type="button" class="ghost-btn" data-action="copy-code" data-ch="${ch.id}">Copy .arch</button>
              <a class="ghost-btn" data-playground-link href="${escapeHtml(firstSrc.playgroundUrl)}" target="_blank" rel="noopener noreferrer">Playground ↗</a>
            </div>
          </div>
          <div class="code-scroll">${codeBlocksHtml}</div>
        </div>
      </div>

      <div class="visual-pane">
        <div class="viewer-card">
          <div class="viewer-toolbar">
            <div class="seg-group" role="group" aria-label="Output views">${viewTabsHtml}</div>
            <div class="viewer-actions">
              <button type="button" class="ghost-btn" data-action="zoom-view" data-ch="${ch.id}">Inspect Fullscreen</button>
              <a class="ghost-btn" data-download-link href="${escapeHtml(firstView.dataUri)}" download="${escapeHtml(firstView.downloadName)}">Download</a>
            </div>
          </div>
          <div class="stage" data-stage>
            <img class="stage-img" src="${escapeHtml(firstView.dataUri)}" alt="${escapeHtml(firstView.caption)}" loading="lazy" decoding="async">
            <pre class="stage-pre is-hidden" tabindex="0"></pre>
          </div>
          <p class="stage-caption" data-caption>${escapeHtml(firstView.caption)}</p>
        </div>

        <details class="facts-details">
          <summary>Semantic Facts (<code>archlang describe --json</code>)</summary>
          <div class="facts-body">
            ${ch.facts.caption ? `<p class="facts-caption">${escapeHtml(ch.facts.caption)}</p>` : ''}
            <div class="table-wrap">
              <table class="facts-table">
                <thead><tr><th>ID</th><th>Label</th><th>Use</th><th class="num">Gross m²</th><th class="num">Net m²</th></tr></thead>
                <tbody>${factsRows}</tbody>
              </table>
            </div>
          </div>
        </details>
      </div>
    </div>
  </section>`;
}

const tocItemsHtml = chapters
  .map(
    (ch) =>
      `<a class="toc-link" href="#${ch.id}"><span class="toc-num">${escapeHtml(ch.num)}</span><span class="toc-title">${escapeHtml(ch.title)}</span></a>`
  )
  .join('');

const heroCardsHtml = chapters
  .map(
    (ch) => `
    <a class="hero-card" href="#${ch.id}">
      <span class="hero-card-num">${escapeHtml(ch.num)}</span>
      <strong>${escapeHtml(ch.title)}</strong>
      <span>${escapeHtml(ch.metrics[3].value)}</span>
    </a>`
  )
  .join('');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <script>
    try {
      const saved = localStorage.getItem('color-scheme');
      if (saved === 'light' || saved === 'dark') {
        document.querySelector('meta[name="color-scheme"]').content = saved;
      }
    } catch {}
  </script>
  <title>ArchLang Capabilities Showcase (v${escapeHtml(archVersion)})</title>
  <style>
    :root {
      color-scheme: light dark;

      --bg-light: #f6f4ef;
      --bg-dark: #111317;
      --surface-light: #ffffff;
      --surface-dark: #191d24;
      --surface-alt-light: #efece4;
      --surface-alt-dark: #222731;
      --border-light: #d7d1c5;
      --border-dark: #2e3543;
      --text-light: #1a1c20;
      --text-dark: #edf0f5;
      --muted-light: #595e68;
      --muted-dark: #9ca5b4;
      --accent-light: #1b4d89;
      --accent-dark: #69a9ff;
      --accent-soft-light: #e5eef8;
      --accent-soft-dark: #1c2d45;
      --ok-light: #166534;
      --ok-dark: #4ade80;
      --code-bg: #161920;
      --code-fg: #e6ebf5;
      --code-border: #2c3340;

      --bg: var(--bg-light);
      --surface: var(--surface-light);
      --surface-alt: var(--surface-alt-light);
      --border: var(--border-light);
      --text: var(--text-light);
      --muted: var(--muted-light);
      --accent: var(--accent-light);
      --accent-soft: var(--accent-soft-light);
      --ok: var(--ok-light);

      --font-sans: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      --font-mono: ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
      --radius: 12px;
      --radius-sm: 8px;
    }

    @media (prefers-color-scheme: dark) {
      :root {
        --bg: var(--bg-dark);
        --surface: var(--surface-dark);
        --surface-alt: var(--surface-alt-dark);
        --border: var(--border-dark);
        --text: var(--text-dark);
        --muted: var(--muted-dark);
        --accent: var(--accent-dark);
        --accent-soft: var(--accent-soft-dark);
        --ok: var(--ok-dark);
      }
    }

    :root:has(> head > meta[name="color-scheme"][content="dark"]) {
      color-scheme: dark;
    }
    :root:has(> head > meta[name="color-scheme"][content="light"]) {
      color-scheme: light;
    }

    @supports (color: light-dark(white, black)) {
      :root {
        --bg: light-dark(var(--bg-light), var(--bg-dark));
        --surface: light-dark(var(--surface-light), var(--surface-dark));
        --surface-alt: light-dark(var(--surface-alt-light), var(--surface-alt-dark));
        --border: light-dark(var(--border-light), var(--border-dark));
        --text: light-dark(var(--text-light), var(--text-dark));
        --muted: light-dark(var(--muted-light), var(--muted-dark));
        --accent: light-dark(var(--accent-light), var(--accent-dark));
        --accent-soft: light-dark(var(--accent-soft-light), var(--accent-soft-dark));
        --ok: light-dark(var(--ok-light), var(--ok-dark));
      }
    }

    * { box-sizing: border-box; }
    html { scroll-behavior: smooth; }
    body {
      margin: 0;
      font-family: var(--font-sans);
      background: var(--bg);
      color: var(--text);
      line-height: 1.55;
      -webkit-font-smoothing: antialiased;
    }

    .topbar {
      position: sticky;
      top: 0;
      z-index: 30;
      background: var(--surface);
      border-block-end: 1px solid var(--border);
      padding-block: 0.75rem;
      padding-inline: 1.25rem;
    }
    .topbar-inner {
      max-inline-size: 1480px;
      margin-inline: auto;
      display: flex;
      align-items: safe center;
      justify-content: space-between;
      gap: 1rem;
      flex-wrap: wrap;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 0.7rem;
      font-weight: 700;
      letter-spacing: -0.02em;
    }
    .brand-badge {
      font-family: var(--font-mono);
      font-size: 0.75rem;
      padding: 0.2rem 0.55rem;
      border-radius: 999px;
      background: var(--accent-soft);
      color: var(--accent);
      border: 1px solid color-mix(in srgb, var(--accent) 28%, transparent);
    }
    .topbar-controls {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .topbar-meta {
      font-size: 0.85rem;
      color: var(--muted);
    }

    .shell {
      max-inline-size: 1480px;
      margin-inline: auto;
      padding-inline: 1.25rem;
      padding-block: 1.5rem 4rem;
      display: grid;
      grid-template-columns: 260px minmax(0, 1fr);
      grid-template-areas: "sidebar main";
      gap: 2rem;
      align-items: start;
    }

    .sidebar {
      grid-area: sidebar;
      position: sticky;
      top: 4.5rem;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 1rem;
    }
    .sidebar-heading {
      font-size: 0.72rem;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--muted);
      margin: 0 0 0.65rem;
    }
    .toc-nav {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }
    .toc-link {
      display: flex;
      align-items: baseline;
      gap: 0.55rem;
      padding: 0.45rem 0.55rem;
      border-radius: var(--radius-sm);
      color: var(--text);
      text-decoration: none;
      font-size: 0.85rem;
    }
    .toc-link:hover, .toc-link:focus-visible {
      background: var(--surface-alt);
      outline: none;
    }
    .toc-num {
      font-family: var(--font-mono);
      font-size: 0.75rem;
      color: var(--accent);
      flex-shrink: 0;
    }
    .toc-title { min-inline-size: 0; }

    .main-stream {
      grid-area: main;
      min-inline-size: 0;
      display: flex;
      flex-direction: column;
      gap: 2.5rem;
    }

    .hero {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 1.75rem;
    }
    .hero h1 {
      margin: 0 0 0.5rem;
      font-size: clamp(1.65rem, 2.5vw, 2.3rem);
      letter-spacing: -0.03em;
      line-height: 1.15;
    }
    .hero p {
      margin: 0 0 1.25rem;
      color: var(--muted);
      max-inline-size: 74ch;
    }
    .hero-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 0.75rem;
    }
    .hero-card {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      padding: 0.85rem;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      background: var(--surface-alt);
      color: var(--text);
      text-decoration: none;
      font-size: 0.84rem;
    }
    .hero-card:hover { border-color: var(--accent); }
    .hero-card-num {
      font-family: var(--font-mono);
      font-size: 0.72rem;
      color: var(--accent);
    }

    .chapter {
      container: chapter / inline-size;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 1.5rem;
      scroll-margin-top: 4.5rem;
    }
    .chapter-header {
      border-block-end: 1px solid var(--border);
      padding-block-end: 1rem;
      margin-block-end: 1.25rem;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
    .chapter-title-row {
      display: flex;
      align-items: flex-start;
      gap: 0.9rem;
    }
    .chapter-num {
      font-family: var(--font-mono);
      font-size: 1rem;
      font-weight: 700;
      color: var(--accent);
      background: var(--accent-soft);
      padding: 0.35rem 0.65rem;
      border-radius: var(--radius-sm);
      flex-shrink: 0;
    }
    .chapter-header h2 {
      margin: 0 0 0.25rem;
      font-size: 1.35rem;
      letter-spacing: -0.02em;
    }
    .chapter-tagline {
      margin: 0;
      color: var(--muted);
      font-size: 0.95rem;
    }
    .pill-row {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
    }
    .pill {
      font-family: var(--font-mono);
      font-size: 0.74rem;
      padding: 0.2rem 0.55rem;
      border-radius: 999px;
      background: var(--surface-alt);
      border: 1px solid var(--border);
    }
    .metrics-strip {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 0.65rem;
    }
    .metric {
      background: var(--surface-alt);
      border-radius: var(--radius-sm);
      padding: 0.5rem 0.75rem;
      display: flex;
      flex-direction: column;
    }
    .metric-label {
      font-size: 0.72rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--muted);
    }
    .metric-value {
      font-family: var(--font-mono);
      font-size: 0.85rem;
      font-weight: 600;
    }

    .chapter-grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 1.25rem;
      align-items: start;
    }

    @container chapter (inline-size > 900px) {
      .chapter-grid {
        grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.15fr);
      }
    }

    .code-pane, .visual-pane {
      min-inline-size: 0;
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .prose-box {
      font-size: 0.92rem;
    }
    .prose-box p { margin: 0 0 0.65rem; }
    .prose-box ul {
      margin: 0;
      padding-inline-start: 1.2rem;
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      color: var(--muted);
    }
    .prose-box code {
      font-family: var(--font-mono);
      font-size: 0.84em;
      background: var(--surface-alt);
      padding: 0.08rem 0.3rem;
      border-radius: 4px;
      color: var(--text);
    }

    .code-card {
      background: var(--code-bg);
      color: var(--code-fg);
      border: 1px solid var(--code-border);
      border-radius: var(--radius-sm);
      overflow: hidden;
    }
    .code-toolbar {
      display: flex;
      align-items: safe center;
      justify-content: space-between;
      gap: 0.5rem;
      flex-wrap: wrap;
      padding: 0.55rem 0.75rem;
      border-block-end: 1px solid var(--code-border);
      background: #1d222c;
    }
    .src-filename {
      font-family: var(--font-mono);
      font-size: 0.78rem;
      color: #b7c2d6;
    }
    .src-tabs {
      display: flex;
      gap: 0.35rem;
      flex-wrap: wrap;
    }
    .src-tab {
      font-family: var(--font-mono);
      font-size: 0.75rem;
      padding: 0.25rem 0.55rem;
      border-radius: 6px;
      border: 1px solid #353e4f;
      background: transparent;
      color: #b7c2d6;
      cursor: pointer;
    }
    .src-tab.is-active {
      background: #2b3850;
      color: #ffffff;
      border-color: #5b8def;
    }
    .code-actions {
      display: flex;
      gap: 0.4rem;
      align-items: center;
    }
    .code-scroll {
      max-block-size: 520px;
      overflow: auto;
      overscroll-behavior: contain;
    }
    .code-pre {
      margin: 0;
      padding: 0.9rem 1rem;
      font-family: var(--font-mono);
      font-size: 0.78rem;
      line-height: 1.5;
      tab-size: 2;
    }

    .tok-comment { color: #7f8ca3; font-style: italic; }
    .tok-string { color: #a5d6a7; }
    .tok-interp { color: #ffd54f; }
    .tok-kw { color: #79b8ff; font-weight: 600; }
    .tok-attr { color: #c792ea; }
    .tok-id { color: #ffcb6b; }
    .tok-number { color: #f78c6c; }
    .tok-const { color: #89ddff; }

    .viewer-card {
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      background: var(--surface-alt);
      padding: 0.75rem;
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
    }
    .viewer-toolbar {
      display: flex;
      align-items: safe center;
      justify-content: space-between;
      gap: 0.5rem;
      flex-wrap: wrap;
    }
    .seg-group {
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem;
    }
    .seg-btn {
      font-family: var(--font-sans);
      font-size: 0.78rem;
      font-weight: 500;
      padding: 0.32rem 0.6rem;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      cursor: pointer;
    }
    .seg-btn.is-active {
      background: var(--accent);
      border-color: var(--accent);
      color: #ffffff;
    }
    .viewer-actions {
      display: flex;
      gap: 0.4rem;
      align-items: center;
      margin-inline-start: auto;
    }
    .ghost-btn, .theme-btn {
      font-family: var(--font-sans);
      font-size: 0.76rem;
      font-weight: 500;
      padding: 0.32rem 0.65rem;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      text-decoration: none;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
    }
    .code-card .ghost-btn {
      background: #232936;
      border-color: #3a4457;
      color: #e6ebf5;
    }
    .ghost-btn:hover, .theme-btn:hover { border-color: var(--accent); }

    .stage {
      background: #ffffff;
      border: 1px solid var(--border);
      border-radius: 6px;
      overflow: hidden;
      min-block-size: 280px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .stage-img {
      display: block;
      inline-size: 100%;
      block-size: auto;
      max-block-size: 620px;
      object-fit: contain;
    }
    .stage-pre {
      margin: 0;
      padding: 1rem;
      inline-size: 100%;
      max-block-size: 560px;
      overflow: auto;
      background: var(--code-bg);
      color: var(--code-fg);
      font-family: var(--font-mono);
      font-size: 0.76rem;
      line-height: 1.38;
      white-space: pre;
    }
    .stage-caption {
      margin: 0;
      font-size: 0.82rem;
      color: var(--muted);
    }

    .facts-details {
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      background: var(--surface-alt);
      padding: 0.6rem 0.85rem;
    }
    .facts-details summary {
      cursor: pointer;
      font-size: 0.84rem;
      font-weight: 600;
    }
    .facts-body {
      margin-block-start: 0.75rem;
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
    }
    .facts-caption {
      margin: 0;
      font-size: 0.82rem;
      color: var(--muted);
    }
    .table-wrap { overflow-x: auto; }
    .facts-table {
      inline-size: 100%;
      border-collapse: collapse;
      font-size: 0.8rem;
    }
    .facts-table th, .facts-table td {
      padding: 0.38rem 0.5rem;
      border-block-end: 1px solid var(--border);
      text-align: start;
    }
    .facts-table .num { text-align: end; font-family: var(--font-mono); }

    .is-hidden { display: none !important; }

    /* Accessible Fullscreen Lightbox (<dialog>) */
    dialog#lightbox {
      inline-size: min(94vw, 1380px);
      block-size: min(90dvh, 920px);
      max-inline-size: none;
      max-block-size: none;
      border: 1px solid var(--border);
      border-radius: var(--radius);
      background: var(--surface);
      color: var(--text);
      padding: 0;
      margin: auto;
    }
    dialog#lightbox[open] {
      display: flex;
      flex-direction: column;
    }
    dialog:modal {
      overscroll-behavior: contain;
    }
    dialog::backdrop {
      background: rgba(10, 12, 18, 0.72);
      backdrop-filter: blur(3px);
      overflow: hidden;
      overscroll-behavior: contain;
    }
    .lightbox-bar {
      display: flex;
      align-items: safe center;
      justify-content: space-between;
      gap: 0.75rem;
      flex-wrap: wrap;
      padding: 0.75rem 1rem;
      border-block-end: 1px solid var(--border);
      background: var(--surface-alt);
    }
    .lightbox-bar h1 {
      margin: 0;
      font-size: 1rem;
      font-weight: 600;
    }
    .lightbox-tools {
      display: flex;
      align-items: center;
      gap: 0.45rem;
    }
    .zoom-readout {
      font-family: var(--font-mono);
      font-size: 0.8rem;
      min-inline-size: 3.5rem;
      text-align: center;
    }
    .lightbox-canvas {
      flex: 1 1 auto;
      min-block-size: 0;
      overflow: hidden;
      background: #ffffff;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: grab;
      user-select: none;
    }
    .lightbox-canvas.is-panning { cursor: grabbing; }
    .lightbox-canvas img {
      display: block;
      max-inline-size: 100%;
      max-block-size: 100%;
      transform-origin: center center;
      pointer-events: none;
    }

    @media (max-width: 1024px) {
      .shell {
        grid-template-columns: minmax(0, 1fr);
        grid-template-areas:
          "sidebar"
          "main";
      }
      .sidebar {
        position: static;
      }
      .toc-nav {
        flex-direction: row;
        flex-wrap: wrap;
      }
    }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <div class="brand">
        <span>ArchLang Capabilities Showcase</span>
        <span class="brand-badge">CLI v${escapeHtml(archVersion)}</span>
      </div>
      <div class="topbar-controls">
        <span class="topbar-meta">7 Chapters · All clean plans pass <code>validate --strict</code></span>
        <button type="button" class="theme-btn" id="themeToggle" aria-label="Toggle color scheme">
          <span id="themeToggleLabel">Dark mode</span>
        </button>
      </div>
    </div>
  </header>

  <div class="shell">
    <aside class="sidebar" aria-label="Showcase sections">
      <p class="sidebar-heading">Capabilities Index</p>
      <nav class="toc-nav">${tocItemsHtml}</nav>
    </aside>

    <main class="main-stream">
      <section class="hero">
        <h1>Declarative Architectural Floor Plans as Code</h1>
        <p>
          Every floor plan, schedule, quantity takeoff, and QA review sheet below is compiled directly from
          <code>.arch</code> source files using <code>@chanmeng666/archlang@${escapeHtml(archVersion)}</code> — zero
          hand-drawn SVG edits. Switch tabs to inspect parametric diffs, multi-storey levels, all 6 themes, circulation
          overlays, and automated agent diagnostics.
        </p>
        <div class="hero-grid">${heroCardsHtml}</div>
      </section>

      ${chapters.map(renderChapterHtml).join('\n')}
    </main>
  </div>

  <dialog id="lightbox" closedby="any" aria-labelledby="lightbox-title">
    <div class="lightbox-bar">
      <h1 id="lightbox-title">Floorplan Inspector</h1>
      <div class="lightbox-tools">
        <button type="button" class="ghost-btn" id="zoomOutBtn" aria-label="Zoom out">−</button>
        <span class="zoom-readout" id="zoomReadout">100%</span>
        <button type="button" class="ghost-btn" id="zoomInBtn" aria-label="Zoom in">+</button>
        <button type="button" class="ghost-btn" id="zoomFitBtn">Fit</button>
        <form method="dialog">
          <button type="submit" class="ghost-btn" autofocus>Close</button>
        </form>
      </div>
    </div>
    <div class="lightbox-canvas" id="lightboxCanvas">
      <img id="lightboxImg" src="" alt="">
    </div>
  </dialog>

  <script id="showcase-data" type="application/json">${PAYLOAD}</script>
  <script>
    (() => {
      const data = JSON.parse(document.getElementById('showcase-data').textContent);
      const byId = Object.fromEntries(data.map((ch) => [ch.id, ch]));

      // 1. Two-state color-scheme toggle (per Modern Web Guidance)
      const metaScheme = document.querySelector('meta[name="color-scheme"]');
      const themeToggle = document.getElementById('themeToggle');
      const themeLabel = document.getElementById('themeToggleLabel');
      const mqDark = window.matchMedia('(prefers-color-scheme: dark)');

      function getSystemScheme() {
        return mqDark.matches ? 'dark' : 'light';
      }
      function getRenderedScheme() {
        const c = metaScheme.content;
        return c === 'light' || c === 'dark' ? c : getSystemScheme();
      }
      function syncThemeButton() {
        const rendered = getRenderedScheme();
        themeLabel.textContent = rendered === 'dark' ? 'Switch to light' : 'Switch to dark';
      }
      function applyStoredScheme() {
        try {
          const saved = localStorage.getItem('color-scheme');
          metaScheme.content = saved === 'light' || saved === 'dark' ? saved : 'light dark';
        } catch {
          metaScheme.content = 'light dark';
        }
        syncThemeButton();
      }
      themeToggle.addEventListener('click', () => {
        const target = getRenderedScheme() === 'dark' ? 'light' : 'dark';
        try {
          if (target === getSystemScheme()) {
            localStorage.removeItem('color-scheme');
            metaScheme.content = 'light dark';
          } else {
            localStorage.setItem('color-scheme', target);
            metaScheme.content = target;
          }
        } catch {
          metaScheme.content = target;
        }
        syncThemeButton();
      });
      mqDark.addEventListener('change', syncThemeButton);
      window.addEventListener('storage', (e) => {
        if (e.key === 'color-scheme') applyStoredScheme();
      });
      syncThemeButton();

      // 2. Chapter view & source switchers
      document.addEventListener('click', async (event) => {
        const btn = event.target.closest('button[data-action]');
        if (!btn) return;
        const action = btn.dataset.action;
        const chId = btn.dataset.ch;
        const ch = byId[chId];
        const sec = document.getElementById(chId);
        if (!ch || !sec) return;

        if (action === 'select-view') {
          const viewId = btn.dataset.view;
          const view = ch.views.find((v) => v.id === viewId);
          if (!view) return;

          sec.querySelectorAll('[data-action="select-view"]').forEach((b) => {
            const active = b.dataset.view === viewId;
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-pressed', active ? 'true' : 'false');
          });

          const img = sec.querySelector('.stage-img');
          const pre = sec.querySelector('.stage-pre');
          const caption = sec.querySelector('[data-caption]');
          const zoomBtn = sec.querySelector('[data-action="zoom-view"]');
          const dlLink = sec.querySelector('[data-download-link]');

          caption.textContent = view.caption;
          if (view.kind === 'image') {
            img.src = view.dataUri;
            img.alt = view.caption;
            img.classList.remove('is-hidden');
            pre.classList.add('is-hidden');
            zoomBtn.disabled = false;
            zoomBtn.classList.remove('is-hidden');
            dlLink.href = view.dataUri;
            dlLink.download = view.downloadName;
            dlLink.classList.remove('is-hidden');
          } else {
            pre.textContent = view.text;
            pre.classList.remove('is-hidden');
            img.classList.add('is-hidden');
            zoomBtn.disabled = true;
            zoomBtn.classList.add('is-hidden');
            dlLink.classList.add('is-hidden');
          }
        } else if (action === 'select-src') {
          const idx = Number(btn.dataset.srcIdx);
          sec.querySelectorAll('[data-action="select-src"]').forEach((b) => {
            const active = Number(b.dataset.srcIdx) === idx;
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-pressed', active ? 'true' : 'false');
          });
          sec.querySelectorAll('[data-src-panel]').forEach((panel) => {
            panel.classList.toggle('is-hidden', Number(panel.dataset.srcPanel) !== idx);
          });
          const pgLink = sec.querySelector('[data-playground-link]');
          if (pgLink && ch.sources[idx]) {
            pgLink.href = ch.sources[idx].playgroundUrl;
          }
        } else if (action === 'copy-code') {
          const activePanel = sec.querySelector('[data-src-panel]:not(.is-hidden)');
          const idx = activePanel ? Number(activePanel.dataset.srcPanel) : 0;
          const rawCode = ch.sources[idx]?.code ?? '';
          try {
            await navigator.clipboard.writeText(rawCode);
            const orig = btn.textContent;
            btn.textContent = 'Copied ✓';
            setTimeout(() => { btn.textContent = orig; }, 1600);
          } catch {
            btn.textContent = 'Copy failed';
          }
        } else if (action === 'zoom-view') {
          const img = sec.querySelector('.stage-img');
          const title = sec.querySelector('h2')?.textContent ?? 'Floorplan Inspector';
          openLightbox(img.src, img.alt, title);
        }
      });

      // 3. Accessible Lightbox <dialog> with zoom + pan + closedby fallback
      const dialog = document.getElementById('lightbox');
      const lbTitle = document.getElementById('lightbox-title');
      const lbCanvas = document.getElementById('lightboxCanvas');
      const lbImg = document.getElementById('lightboxImg');
      const zoomReadout = document.getElementById('zoomReadout');
      let scale = 1;
      let panX = 0;
      let panY = 0;

      function applyTransform() {
        lbImg.style.transform = 'translate(' + panX + 'px, ' + panY + 'px) scale(' + scale + ')';
        zoomReadout.textContent = Math.round(scale * 100) + '%';
      }
      function resetTransform() {
        scale = 1;
        panX = 0;
        panY = 0;
        applyTransform();
      }
      function openLightbox(src, alt, title) {
        lbTitle.textContent = title;
        lbImg.src = src;
        lbImg.alt = alt;
        resetTransform();
        dialog.showModal();
      }

      document.getElementById('zoomInBtn').addEventListener('click', () => {
        scale = Math.min(6, +(scale * 1.25).toFixed(2));
        applyTransform();
      });
      document.getElementById('zoomOutBtn').addEventListener('click', () => {
        scale = Math.max(0.5, +(scale / 1.25).toFixed(2));
        applyTransform();
      });
      document.getElementById('zoomFitBtn').addEventListener('click', resetTransform);

      lbCanvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
        scale = Math.min(6, Math.max(0.5, +(scale * factor).toFixed(3)));
        applyTransform();
      }, { passive: false });

      let dragging = false;
      let startX = 0;
      let startY = 0;
      lbCanvas.addEventListener('pointerdown', (e) => {
        dragging = true;
        startX = e.clientX - panX;
        startY = e.clientY - panY;
        lbCanvas.classList.add('is-panning');
        lbCanvas.setPointerCapture(e.pointerId);
      });
      lbCanvas.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        panX = e.clientX - startX;
        panY = e.clientY - startY;
        applyTransform();
      });
      const stopDrag = () => {
        dragging = false;
        lbCanvas.classList.remove('is-panning');
      };
      lbCanvas.addEventListener('pointerup', stopDrag);
      lbCanvas.addEventListener('pointercancel', stopDrag);

      dialog.addEventListener('close', () => {
        dialog.returnValue = '';
      });

      if (!('closedBy' in HTMLDialogElement.prototype)) {
        const outside = (e, dlg) => {
          const r = dlg.getBoundingClientRect();
          return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        };
        let pressedOutside = false;
        dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, dialog); });
        dialog.addEventListener('pointerup', (e) => { if (pressedOutside && outside(e, dialog)) dialog.close(); });
      }
    })();
  </script>
</body>
</html>
`;

fs.writeFileSync(OUT_HTML, html, 'utf8');
const sizeKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
console.log(`Built ${path.relative(process.cwd(), OUT_HTML)} (${sizeKb} KB) across ${chapters.length} chapters.`);
for (const ch of chapters) {
  const imgCount = ch.views.filter((v) => v.kind === 'image').length;
  console.log(`  ${ch.num} ${ch.title}: ${imgCount} rendered views, ${ch.views.length} total tabs`);
}
