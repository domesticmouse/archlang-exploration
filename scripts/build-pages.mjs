#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked, Renderer } from 'marked';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DOCS_DIR = path.join(ROOT_DIR, 'docs');
const OUT_DIR = path.join(ROOT_DIR, '_site');

const REPO_OWNER = 'domesticmouse';
const REPO_NAME = 'archlang-exploration';
const BRANCH = 'main';
const GITHUB_BASE = `https://github.com/${REPO_OWNER}/${REPO_NAME}`;

const DOC_PAGES = [
  {
    srcRel: 'docs/tutorial.md',
    route: 'tutorial',
    navLabel: 'Tutorial',
    section: 'Guides',
    summary:
      'Step-by-step walkthrough of how this repo was built: skills, workspace MCP plugin, /wayfinder workflow, S1–S4 experiments, and visual showcase.',
  },
  {
    srcRel: 'docs/evaluation.md',
    route: 'evaluation',
    navLabel: 'Evaluation',
    section: 'Evaluation',
    summary:
      'Final practitioner & agent-DSL verdict (2 Green / 6 Amber / 0 Red), three-tier adoption guidance, DSL patterns, and CLI vs. MCP findings.',
  },
  {
    srcRel: 'docs/rubric.md',
    route: 'rubric',
    navLabel: 'Rubric',
    section: 'Evaluation',
    summary:
      '8-dimension evaluation rubric, hard pass/fail gates, lint/taste baseline, and S1–S4 scenario ladder.',
  },
  {
    srcRel: 'docs/research/archlang-spec-and-surface.md',
    route: 'research/archlang-spec-and-surface',
    navLabel: 'Spec & Surface',
    section: 'Evaluation',
    summary:
      'Primary-source audit of ArchLang v1.71.1 grammar, CLI subcommands, and hosted MCP tool parity.',
  },
  {
    srcRel: 'docs/agents/issue-tracker.md',
    route: 'agents/issue-tracker',
    navLabel: 'Issue Tracker',
    section: 'Agent Conventions',
    summary:
      'GitHub issue tracking conventions via gh CLI, including sub-issues, blocked_by dependencies, and Wayfinder operations.',
  },
  {
    srcRel: 'docs/agents/triage-labels.md',
    route: 'agents/triage-labels',
    navLabel: 'Triage Labels',
    section: 'Agent Conventions',
    summary:
      'Mapping between canonical skill triage roles and the five GitHub issue labels used in this repository.',
  },
  {
    srcRel: 'docs/agents/domain.md',
    route: 'agents/domain',
    navLabel: 'Domain Docs',
    section: 'Agent Conventions',
    summary:
      'Single-context domain documentation layout conventions for GLOSSARY.md and docs/adr/.',
  },
];

const DOC_PAGE_BY_SRC = new Map(DOC_PAGES.map((p) => [p.srcRel, p]));

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeAttr(str) {
  return escapeHtml(str).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function stripTags(html) {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function slugify(text, seen) {
  const base =
    text
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-') || 'section';

  const count = seen.get(base) ?? 0;
  seen.set(base, count + 1);
  return count === 0 ? base : `${base}-${count + 1}`;
}

function toPosix(p) {
  return p.split(path.sep).join('/');
}

function routeHref(fromRoute, toRoute) {
  if (fromRoute === toRoute) return './';
  const rel = path.posix.relative(fromRoute || '.', toRoute || '.');
  if (!rel || rel === '.') return './';
  return rel.endsWith('/') ? rel : `${rel}/`;
}

function extractTitle(markdown, fallback) {
  const match = markdown.match(/^#\s+(.+)$/m);
  return match ? match[1].trim() : fallback;
}

function resolveDocLink(rawHref, srcAbs, currentRoute) {
  if (
    !rawHref ||
    rawHref.startsWith('#') ||
    rawHref.startsWith('http://') ||
    rawHref.startsWith('https://') ||
    rawHref.startsWith('mailto:')
  ) {
    return rawHref;
  }

  const hashIdx = rawHref.indexOf('#');
  const rawPath = hashIdx === -1 ? rawHref : rawHref.slice(0, hashIdx);
  const hash = hashIdx === -1 ? '' : rawHref.slice(hashIdx);

  if (!rawPath) return hash;

  const resolvedAbs = path.resolve(path.dirname(srcAbs), rawPath);
  const repoRel = toPosix(path.relative(ROOT_DIR, resolvedAbs));

  const targetDoc = DOC_PAGE_BY_SRC.get(repoRel);
  if (targetDoc) {
    return `${routeHref(currentRoute, targetDoc.route)}${hash}`;
  }

  if (repoRel === 'docs/showcase/index.html') {
    return `${routeHref(currentRoute, 'showcase')}${hash}`;
  }

  let stat;
  try {
    stat = fs.statSync(resolvedAbs);
  } catch {
    throw new Error(
      `Broken relative link "${rawHref}" in ${toPosix(path.relative(ROOT_DIR, srcAbs))} -> resolved to missing path ${repoRel}`
    );
  }

  if (stat.isDirectory()) {
    return `${GITHUB_BASE}/tree/${BRANCH}/${repoRel}${hash}`;
  }
  return `${GITHUB_BASE}/blob/${BRANCH}/${repoRel}${hash}`;
}

function renderMarkdownPage(page) {
  const srcAbs = path.join(ROOT_DIR, page.srcRel);
  const markdown = fs.readFileSync(srcAbs, 'utf8');
  const pageTitle = extractTitle(markdown, page.navLabel);

  const headings = [];
  const seenSlugs = new Map();
  let hasMermaid = false;

  const marked = new Marked({ gfm: true, breaks: false });
  const baseRenderer = new Renderer();

  marked.use({
    renderer: {
      heading({ tokens, depth }) {
        const innerHtml = this.parser.parseInline(tokens);
        const plainText = stripTags(innerHtml).trim();
        const id = slugify(plainText, seenSlugs);
        if (depth === 2 || depth === 3) {
          headings.push({ level: depth, id, text: plainText });
        }
        return `<h${depth} id="${escapeAttr(id)}">${innerHtml}</h${depth}>\n`;
      },
      code({ text, lang }) {
        const cleanLang = (lang || '').trim();
        if (cleanLang.toLowerCase() === 'mermaid') {
          hasMermaid = true;
          return `<div class="mermaid-wrap"><div class="mermaid" data-mermaid-source="${escapeAttr(
            text
          )}">${escapeHtml(text)}</div></div>\n`;
        }
        const classAttr = cleanLang ? ` class="language-${escapeAttr(cleanLang)}"` : '';
        return `<div class="code-wrap"><pre class="code-block"><code${classAttr}>${escapeHtml(
          text
        )}</code></pre></div>\n`;
      },
      table(token) {
        const tableHtml = baseRenderer.table.call(this, token);
        return `<div tabindex="0" role="region" aria-label="Data table" class="table-wrapper">${tableHtml}</div>\n`;
      },
      link({ href, title, tokens }) {
        const resolved = resolveDocLink(href, srcAbs, page.route);
        const label = this.parser.parseInline(tokens);
        const titleAttr = title ? ` title="${escapeAttr(title)}"` : '';
        const isExternal = resolved.startsWith('http://') || resolved.startsWith('https://');
        const extAttrs = isExternal ? ' target="_blank" rel="noopener"' : '';
        return `<a href="${escapeAttr(resolved)}"${titleAttr}${extAttrs}>${label}</a>`;
      },
    },
  });

  const bodyHtml = marked.parse(markdown);
  return { pageTitle, headings, hasMermaid, bodyHtml };
}

function renderNavbar(currentRoute) {
  const navItems = [
    { label: 'Home', route: '' },
    { label: 'Showcase', route: 'showcase' },
    { label: 'Tutorial', route: 'tutorial' },
    { label: 'Evaluation', route: 'evaluation' },
    { label: 'Rubric', route: 'rubric' },
    { label: 'Research', route: 'research/archlang-spec-and-surface' },
  ];

  const listItems = navItems
    .map((item) => {
      const href = routeHref(currentRoute, item.route);
      const currentAttr = currentRoute === item.route ? ' aria-current="page"' : '';
      return `<li><a href="${escapeAttr(href)}"${currentAttr}>${escapeHtml(item.label)}</a></li>`;
    })
    .join('\n          ');

  const homeHref = routeHref(currentRoute, '');

  return `<header class="site-header">
    <div class="header-inner">
      <a class="site-brand" href="${escapeAttr(homeHref)}">
        <span>ArchLang Exploration</span>
        <span class="brand-badge">v1.71.1</span>
      </a>

      <nav class="site-nav" aria-label="Primary">
        <button
          class="menu-button"
          type="button"
          popovertarget="site-menu"
          popovertargetaction="toggle"
          aria-controls="site-menu"
        >
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <line x1="4" y1="7" x2="20" y2="7"></line>
            <line x1="4" y1="12" x2="20" y2="12"></line>
            <line x1="4" y1="17" x2="20" y2="17"></line>
          </svg>
          <span>Menu</span>
        </button>

        <ul id="site-menu" class="site-menu" popover="auto">
          ${listItems}
          <li><a href="${escapeAttr(GITHUB_BASE)}" target="_blank" rel="noopener">GitHub</a></li>
        </ul>
      </nav>

      <div class="header-actions">
        <button type="button" class="theme-btn" id="themeToggle" aria-label="Toggle color scheme">
          <span id="themeToggleLabel">Dark mode</span>
        </button>
      </div>
    </div>
  </header>`;
}

function renderSidebarDocsIndex(currentRoute) {
  const sections = ['Guides', 'Evaluation', 'Agent Conventions'];
  const groupsHtml = sections
    .map((secName) => {
      const items = DOC_PAGES.filter((p) => p.section === secName)
        .map((p) => {
          const href = routeHref(currentRoute, p.route);
          const currentAttr = currentRoute === p.route ? ' aria-current="page"' : '';
          return `<li><a class="side-link" href="${escapeAttr(href)}"${currentAttr}>${escapeHtml(
            p.navLabel
          )}</a></li>`;
        })
        .join('\n            ');
      return `<div class="side-group">
          <p class="sidebar-heading">${escapeHtml(secName)}</p>
          <ul class="side-list">
            ${items}
          </ul>
        </div>`;
    })
    .join('\n        ');

  const showcaseHref = routeHref(currentRoute, 'showcase');
  return `<div class="side-group">
          <p class="sidebar-heading">Interactive</p>
          <ul class="side-list">
            <li><a class="side-link" href="${escapeAttr(showcaseHref)}">Visual Showcase</a></li>
          </ul>
        </div>
        ${groupsHtml}`;
}

function buildHtmlShell({
  title,
  description,
  currentRoute,
  mainHtml,
  hasMermaid = false,
  githubSourcePath = null,
}) {
  const sourceLinkHtml = githubSourcePath
    ? `<a href="${escapeAttr(`${GITHUB_BASE}/blob/${BRANCH}/${githubSourcePath}`)}" target="_blank" rel="noopener">View source on GitHub</a>`
    : `<a href="${escapeAttr(GITHUB_BASE)}" target="_blank" rel="noopener">Repository on GitHub</a>`;

  const mermaidScript = hasMermaid
    ? `
  <script type="module">
    import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs';

    const nodes = [...document.querySelectorAll('.mermaid[data-mermaid-source]')];
    let renderCount = 0;

    function getEffectiveDark() {
      const meta = document.querySelector('meta[name="color-scheme"]');
      const val = meta ? meta.content : 'light dark';
      if (val === 'dark') return true;
      if (val === 'light') return false;
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }

    async function renderMermaidDiagrams() {
      const isDark = getEffectiveDark();
      mermaid.initialize({
        startOnLoad: false,
        theme: isDark ? 'dark' : 'default',
        securityLevel: 'loose',
      });
      for (const el of nodes) {
        const src = el.dataset.mermaidSource || '';
        renderCount += 1;
        try {
          const { svg } = await mermaid.render('mermaid-diagram-' + renderCount, src);
          el.innerHTML = svg;
        } catch (err) {
          el.textContent = src;
          console.error('Mermaid render failed:', err);
        }
      }
    }

    await renderMermaidDiagrams();
    window.addEventListener('color-scheme-change', () => {
      renderMermaidDiagrams();
    });
  </script>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escapeAttr(description)}">
  <meta name="color-scheme" content="light dark">
  <script>
    try {
      document.querySelector('meta[name="color-scheme"]').content = localStorage.getItem('color-scheme') ?? 'light dark';
    } catch {}
  </script>
  <title>${escapeHtml(title)} — ArchLang Exploration</title>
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
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
      min-block-size: 100dvh;
      display: flex;
      flex-direction: column;
    }

    :focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }

    /* Header & Responsive Navbar (Modern Web Guidance) */
    .site-header {
      position: sticky;
      top: 0;
      z-index: 30;
      background: var(--surface);
      border-block-end: 1px solid var(--border);
      padding-block: 0.7rem;
      padding-inline: 1.25rem;
    }
    .header-inner {
      max-inline-size: 1380px;
      margin-inline: auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
    }
    .header-inner > * {
      flex-shrink: 0;
      white-space: nowrap;
    }
    .site-brand {
      display: inline-flex;
      align-items: center;
      gap: 0.6rem;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--text);
      text-decoration: none;
    }
    .brand-badge {
      font-family: var(--font-mono);
      font-size: 0.75rem;
      padding: 0.18rem 0.52rem;
      border-radius: 999px;
      background: var(--accent-soft);
      color: var(--accent);
      border: 1px solid color-mix(in srgb, var(--accent) 28%, transparent);
    }
    .site-nav {
      display: flex;
      align-items: center;
      margin-inline-start: auto;
    }
    .menu-button {
      anchor-name: --menu-button;
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      font-family: var(--font-sans);
      font-size: 0.84rem;
      font-weight: 500;
      padding: 0.38rem 0.75rem;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      cursor: pointer;
    }
    .menu-button:hover { border-color: var(--accent); }

    .site-menu {
      position: fixed;
      inset: auto;
      inset-block-start: 4.25rem;
      inset-block-start: anchor(--menu-button bottom);
      inset-inline-end: 1.25rem;
      inline-size: min(80dvw, 18rem);
      max-inline-size: calc(100dvw - 2rem);
      block-size: fit-content;
      max-block-size: calc(100dvh - 6rem);
      margin: 0.45rem 0 0;
      padding: 0.5rem;
      list-style: none;
      background: var(--surface);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.18);
      overflow: auto;
    }
    .site-menu a {
      display: block;
      padding: 0.48rem 0.75rem;
      border-radius: var(--radius-sm);
      color: var(--text);
      text-decoration: none;
      font-size: 0.88rem;
      border-inline-start: 3px solid transparent;
    }
    .site-menu a:hover {
      background: var(--surface-alt);
    }
    .site-menu a[aria-current="page"] {
      background: var(--accent-soft);
      color: var(--accent);
      font-weight: 600;
      border-inline-start-color: var(--accent);
    }

    @supports not selector(:popover-open) {
      [popover]:not(.\:popover-open) {
        display: none;
      }
    }

    .site-header.is-measuring * {
      transition: none !important;
    }

    .site-header.is-wide .menu-button {
      display: none;
    }
    .site-header.is-wide .site-menu {
      position: static;
      display: flex;
      align-items: center;
      gap: 0.2rem;
      inline-size: auto;
      max-inline-size: none;
      block-size: auto;
      max-block-size: none;
      overflow: visible;
      margin: 0;
      padding: 0;
      border: 0;
      background: transparent;
      box-shadow: none;
    }
    .site-header.is-wide .site-menu::backdrop {
      display: none;
    }
    .site-header.is-wide .site-menu a {
      padding: 0.35rem 0.65rem;
      border-inline-start: 0;
      border-block-end: 2px solid transparent;
    }
    .site-header.is-wide .site-menu a[aria-current="page"] {
      border-block-end-color: var(--accent);
    }

    @media (forced-colors: active) {
      .site-menu a[aria-current="page"],
      .side-link[aria-current="page"] {
        border: 2px solid Highlight;
      }
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .theme-btn, .btn {
      font-family: var(--font-sans);
      font-size: 0.82rem;
      font-weight: 500;
      padding: 0.38rem 0.78rem;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      text-decoration: none;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
    }
    .theme-btn:hover, .btn:hover { border-color: var(--accent); }
    .btn-primary {
      background: var(--accent);
      border-color: var(--accent);
      color: #ffffff;
    }
    .btn-primary:hover { opacity: 0.92; }

    /* Main Container & Layouts */
    .page-wrap {
      flex: 1;
      inline-size: 100%;
      max-inline-size: 1380px;
      margin-inline: auto;
      padding-inline: 1.25rem;
      padding-block: 1.75rem 3.5rem;
    }

    .doc-shell {
      display: grid;
      grid-template-columns: 260px minmax(0, 1fr);
      gap: 2rem;
      align-items: start;
    }
    .sidebar {
      position: sticky;
      top: 4.5rem;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 1rem;
      max-block-size: calc(100dvh - 5.5rem);
      overflow: auto;
      display: flex;
      flex-direction: column;
      gap: 1.1rem;
    }
    .sidebar-heading {
      font-size: 0.72rem;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--muted);
      margin: 0 0 0.45rem;
      font-weight: 600;
    }
    .side-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
    }
    .side-link {
      display: block;
      padding: 0.35rem 0.55rem;
      border-radius: var(--radius-sm);
      color: var(--text);
      text-decoration: none;
      font-size: 0.85rem;
      border-inline-start: 2px solid transparent;
    }
    .side-link:hover { background: var(--surface-alt); }
    .side-link[aria-current="page"] {
      background: var(--accent-soft);
      color: var(--accent);
      font-weight: 600;
      border-inline-start-color: var(--accent);
    }
    .toc-sub {
      padding-inline-start: 1.1rem;
      font-size: 0.8rem;
      color: var(--muted);
    }

    /* Home Page */
    .hero {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 2rem;
      margin-block-end: 2rem;
    }
    .hero-eyebrow {
      font-family: var(--font-mono);
      font-size: 0.78rem;
      color: var(--ok);
      background: color-mix(in srgb, var(--ok) 12%, transparent);
      border: 1px solid color-mix(in srgb, var(--ok) 30%, transparent);
      padding: 0.22rem 0.65rem;
      border-radius: 999px;
      display: inline-block;
      margin-block-end: 0.85rem;
    }
    .hero h1 {
      margin: 0 0 0.65rem;
      font-size: clamp(1.75rem, 3vw, 2.5rem);
      letter-spacing: -0.03em;
      line-height: 1.15;
    }
    .hero p {
      margin: 0 0 1.35rem;
      color: var(--muted);
      max-inline-size: 72ch;
      font-size: 1.02rem;
    }
    .hero-cta {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
    }
    .section-block {
      margin-block-end: 2.2rem;
    }
    .section-block h2 {
      font-size: 1.25rem;
      letter-spacing: -0.02em;
      margin: 0 0 0.9rem;
    }
    .card-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 1rem;
    }
    .doc-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 1.25rem;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      text-decoration: none;
      color: var(--text);
      transition: border-color 0.15s ease, transform 0.15s ease;
    }
    .doc-card:hover {
      border-color: var(--accent);
      transform: translateY(-1px);
    }
    .doc-card-tag {
      font-family: var(--font-mono);
      font-size: 0.72rem;
      color: var(--accent);
    }
    .doc-card h3 {
      margin: 0;
      font-size: 1.08rem;
      letter-spacing: -0.01em;
    }
    .doc-card p {
      margin: 0;
      font-size: 0.88rem;
      color: var(--muted);
    }

    /* Article Prose */
    .doc-article {
      min-inline-size: 0;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: clamp(1.25rem, 3vw, 2.5rem);
    }
    .doc-article > :first-child { margin-block-start: 0; }
    .doc-article h1 {
      font-size: clamp(1.6rem, 2.6vw, 2.2rem);
      letter-spacing: -0.03em;
      line-height: 1.2;
      margin: 0 0 1rem;
      padding-block-end: 0.75rem;
      border-block-end: 1px solid var(--border);
    }
    .doc-article h2 {
      font-size: 1.4rem;
      letter-spacing: -0.02em;
      margin: 2.1rem 0 0.75rem;
      padding-block-end: 0.35rem;
      border-block-end: 1px solid var(--border);
      scroll-margin-top: 4.75rem;
    }
    .doc-article h3 {
      font-size: 1.12rem;
      letter-spacing: -0.01em;
      margin: 1.5rem 0 0.5rem;
      scroll-margin-top: 4.75rem;
    }
    .doc-article p, .doc-article ul, .doc-article ol {
      margin: 0 0 1rem;
    }
    .doc-article li + li { margin-block-start: 0.3rem; }
    .doc-article a {
      color: var(--accent);
      text-decoration: underline;
      text-underline-offset: 2px;
    }
    .doc-article hr {
      border: 0;
      border-block-start: 1px solid var(--border);
      margin-block: 1.75rem;
    }
    .doc-article blockquote {
      margin: 0 0 1.1rem;
      padding: 0.65rem 1rem;
      border-inline-start: 4px solid var(--accent);
      background: var(--surface-alt);
      border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
    }
    .doc-article blockquote > :last-child { margin-block-end: 0; }

    .doc-article code {
      font-family: var(--font-mono);
      font-size: 0.86em;
      background: var(--surface-alt);
      padding: 0.12rem 0.35rem;
      border-radius: 5px;
      border: 1px solid color-mix(in srgb, var(--border) 70%, transparent);
    }
    .code-wrap {
      margin: 0 0 1.25rem;
      border-radius: var(--radius-sm);
      border: 1px solid var(--code-border);
      background: var(--code-bg);
      overflow: hidden;
    }
    .code-block {
      margin: 0;
      padding: 0.95rem 1.1rem;
      overflow-x: auto;
      color: var(--code-fg);
      font-family: var(--font-mono);
      font-size: 0.82rem;
      line-height: 1.5;
    }
    .code-block code {
      background: transparent;
      border: 0;
      padding: 0;
      color: inherit;
      font-size: inherit;
    }

    /* Responsive Tables (Modern Web Guidance) */
    .table-wrapper {
      overflow: auto;
      max-inline-size: 100%;
      max-block-size: min(560px, 75dvh);
      margin-block-end: 1.35rem;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      container-type: inline-size;
    }
    .table-wrapper table {
      inline-size: 100%;
      border-collapse: separate;
      border-spacing: 0;
      font-size: 0.88rem;
    }
    .table-wrapper thead {
      position: sticky;
      inset-block-start: 0;
      z-index: 1;
    }
    .table-wrapper th, .table-wrapper td {
      padding: 0.55rem 0.75rem;
      text-align: start;
      vertical-align: top;
      border-block-end: 1px solid var(--border);
      border-inline-end: 1px solid var(--border);
    }
    .table-wrapper th:last-child, .table-wrapper td:last-child {
      border-inline-end: 0;
    }
    .table-wrapper tbody tr:last-child td {
      border-block-end: 0;
    }
    .table-wrapper thead th {
      background: var(--surface-alt);
      font-weight: 600;
    }
    .table-wrapper tbody tr:nth-child(even) td {
      background: color-mix(in srgb, var(--surface-alt) 40%, transparent);
    }

    .mermaid-wrap {
      margin: 0 0 1.35rem;
      padding: 1rem;
      background: var(--surface-alt);
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      overflow-x: auto;
      text-align: center;
    }

    /* Footer */
    .site-footer {
      border-block-start: 1px solid var(--border);
      background: var(--surface);
      padding-block: 1.1rem;
      padding-inline: 1.25rem;
      font-size: 0.84rem;
      color: var(--muted);
    }
    .footer-inner {
      max-inline-size: 1380px;
      margin-inline: auto;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 0.75rem;
    }
    .site-footer a { color: var(--accent); }

    @media (max-width: 960px) {
      .doc-shell {
        grid-template-columns: minmax(0, 1fr);
      }
      .sidebar {
        position: static;
        max-block-size: none;
      }
    }
  </style>
</head>
<body>
  ${renderNavbar(currentRoute)}

  <main class="page-wrap">
    ${mainHtml}
  </main>

  <footer class="site-footer">
    <div class="footer-inner">
      <span>ArchLang Exploration (<code>@chanmeng666/archlang@1.71.1</code>)</span>
      <span>${sourceLinkHtml}</span>
    </div>
  </footer>

  <script>
    (() => {
      // 1. Popover polyfill only when native support is missing
      if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
        import('https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js');
      }

      // 2. Responsive Navbar with ResizeObserver (Modern Web Guidance)
      const header = document.querySelector('.site-header');
      const inner = document.querySelector('.header-inner');
      const menu = document.getElementById('site-menu');
      let lastCollapsedWidth = 0;

      function syncNavLayout() {
        if (!header || !inner || !menu) return;
        const wasOpen = !header.classList.contains('is-wide') && menu.matches(':popover-open');
        header.classList.add('is-measuring');
        if (wasOpen) {
          try { menu.hidePopover(); } catch {}
        }

        header.classList.add('is-wide');
        menu.removeAttribute('popover');

        const fits = inner.scrollWidth <= inner.clientWidth;
        if (!fits) {
          header.classList.remove('is-wide');
          menu.setAttribute('popover', 'auto');
          lastCollapsedWidth = header.getBoundingClientRect().width;
          if (wasOpen) {
            try { menu.showPopover(); } catch {}
          }
        } else {
          lastCollapsedWidth = 0;
        }

        requestAnimationFrame(() => {
          header.classList.remove('is-measuring');
        });
      }

      if (header && menu && typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(() => {
          const isWide = header.classList.contains('is-wide');
          const curWidth = header.getBoundingClientRect().width;
          if (isWide || curWidth > lastCollapsedWidth) {
            syncNavLayout();
          }
        });
        ro.observe(header);
        ro.observe(menu);
        syncNavLayout();
      }

      // 3. Two-state color-scheme toggle (Modern Web Guidance)
      const metaScheme = document.querySelector('meta[name="color-scheme"]');
      const themeToggle = document.getElementById('themeToggle');
      const themeLabel = document.getElementById('themeToggleLabel');
      const mql = window.matchMedia('(prefers-color-scheme: dark)');

      function getRenderedScheme() {
        const val = metaScheme ? metaScheme.content : 'light dark';
        if (val === 'dark' || val === 'light') return val;
        return mql.matches ? 'dark' : 'light';
      }

      function updateThemeLabel() {
        if (!themeLabel) return;
        themeLabel.textContent = getRenderedScheme() === 'dark' ? 'Light mode' : 'Dark mode';
      }

      function applySchemeContent(content) {
        if (metaScheme) metaScheme.content = content;
        updateThemeLabel();
        window.dispatchEvent(new CustomEvent('color-scheme-change'));
      }

      updateThemeLabel();

      if (themeToggle) {
        themeToggle.addEventListener('click', () => {
          const target = getRenderedScheme() === 'dark' ? 'light' : 'dark';
          const sys = mql.matches ? 'dark' : 'light';
          if (target === sys) {
            try { localStorage.removeItem('color-scheme'); } catch {}
            applySchemeContent('light dark');
          } else {
            try { localStorage.setItem('color-scheme', target); } catch {}
            applySchemeContent(target);
          }
        });
      }

      window.addEventListener('storage', (e) => {
        if (e.key === 'color-scheme') {
          applySchemeContent(e.newValue ?? 'light dark');
        }
      });

      mql.addEventListener('change', () => {
        updateThemeLabel();
        if (!metaScheme || metaScheme.content === 'light dark') {
          window.dispatchEvent(new CustomEvent('color-scheme-change'));
        }
      });
    })();
  </script>${mermaidScript}
</body>
</html>
`;
}

function buildHomePage() {
  const sections = [
    {
      heading: 'Interactive Showcase & Guides',
      cards: [
        {
          tag: 'Interactive · 7 Chapters',
          title: 'Capabilities Visual Showcase',
          href: 'showcase/',
          summary:
            'Explore .arch sources, rendered SVG/PNG floorplans, themes, multi-storey views, and automated QA sheets directly in the browser.',
        },
        ...DOC_PAGES.filter((p) => p.section === 'Guides').map((p) => ({
          tag: 'Guide',
          title: p.navLabel,
          href: `${p.route}/`,
          summary: p.summary,
        })),
      ],
    },
    {
      heading: 'Evaluation & Spec Research',
      cards: DOC_PAGES.filter((p) => p.section === 'Evaluation').map((p) => ({
        tag: p.route.startsWith('research/') ? 'Primary Research' : 'Evaluation',
        title: p.navLabel,
        href: `${p.route}/`,
        summary: p.summary,
      })),
    },
    {
      heading: 'Agent Workflow & Repo Conventions',
      cards: [
        ...DOC_PAGES.filter((p) => p.section === 'Agent Conventions').map((p) => ({
          tag: 'Agent Docs',
          title: p.navLabel,
          href: `${p.route}/`,
          summary: p.summary,
        })),
        {
          tag: 'GitHub Repository',
          title: 'S1–S4 Experiments & Artifacts',
          href: `${GITHUB_BASE}/tree/${BRANCH}/experiments`,
          summary:
            'Raw .arch sources, compiled SVGs/PDFs/DXFs, preview sheets, and CLI-vs-MCP bake-off metrics on GitHub.',
          external: true,
        },
      ],
    },
  ];

  const sectionsHtml = sections
    .map((sec) => {
      const cardsHtml = sec.cards
        .map((c) => {
          const extAttrs = c.external ? ' target="_blank" rel="noopener"' : '';
          return `<a class="doc-card" href="${escapeAttr(c.href)}"${extAttrs}>
          <span class="doc-card-tag">${escapeHtml(c.tag)}</span>
          <h3>${escapeHtml(c.title)}</h3>
          <p>${escapeHtml(c.summary)}</p>
        </a>`;
        })
        .join('\n        ');

      return `<section class="section-block">
      <h2>${escapeHtml(sec.heading)}</h2>
      <div class="card-grid">
        ${cardsHtml}
      </div>
    </section>`;
    })
    .join('\n    ');

  const mainHtml = `<section class="hero">
      <span class="hero-eyebrow">Scorecard: 2 Green · 6 Amber · 0 Red (All Hard Gates Passed)</span>
      <h1>ArchLang Exploration &amp; Evaluation</h1>
      <p>
        Practitioner and agent-native DSL evaluation of ArchLang (<code>@chanmeng666/archlang@1.71.1</code> CLI and
        hosted MCP), including the interactive floor-plan showcase, end-to-end repository tutorial, 8-dimension rubric,
        spec audit, and agent conventions.
      </p>
      <div class="hero-cta">
        <a class="btn btn-primary" href="showcase/">Open Visual Showcase</a>
        <a class="btn" href="tutorial/">Read the Tutorial</a>
        <a class="btn" href="evaluation/">View Evaluation Report</a>
      </div>
    </section>

    ${sectionsHtml}`;

  return buildHtmlShell({
    title: 'Docs Home',
    description:
      'Hosted documentation, tutorial, evaluation report, rubric, spec audit, and interactive visual showcase for archlang-exploration.',
    currentRoute: '',
    mainHtml,
  });
}

function buildDocPage(page) {
  const { pageTitle, headings, hasMermaid, bodyHtml } = renderMarkdownPage(page);

  const tocHtml =
    headings.length > 0
      ? `<div class="side-group">
          <p class="sidebar-heading">On this page</p>
          <ul class="side-list">
            ${headings
              .map(
                (h) =>
                  `<li><a class="side-link${h.level === 3 ? ' toc-sub' : ''}" href="#${escapeAttr(
                    h.id
                  )}">${escapeHtml(h.text)}</a></li>`
              )
              .join('\n            ')}
          </ul>
        </div>`
      : '';

  const mainHtml = `<div class="doc-shell">
      <aside class="sidebar" aria-label="Documentation navigation">
        ${renderSidebarDocsIndex(page.route)}
        ${tocHtml}
      </aside>
      <article class="doc-article">
        ${bodyHtml}
      </article>
    </div>`;

  return buildHtmlShell({
    title: pageTitle,
    description: page.summary,
    currentRoute: page.route,
    mainHtml,
    hasMermaid,
    githubSourcePath: page.srcRel,
  });
}

function copyAndPatchShowcase() {
  const srcHtmlPath = path.join(DOCS_DIR, 'showcase', 'index.html');
  const destDir = path.join(OUT_DIR, 'showcase');
  const destHtmlPath = path.join(destDir, 'index.html');
  const anchor = '<div class="topbar-controls">';

  const rawHtml = fs.readFileSync(srcHtmlPath, 'utf8');
  const idx = rawHtml.indexOf(anchor);
  if (idx === -1) {
    throw new Error(`Expected anchor "${anchor}" not found in docs/showcase/index.html`);
  }

  const injected =
    rawHtml.slice(0, idx + anchor.length) +
    '\n        <a class="ghost-btn" href="../">← Docs</a>' +
    rawHtml.slice(idx + anchor.length);

  fs.mkdirSync(destDir, { recursive: true });
  fs.writeFileSync(destHtmlPath, injected, 'utf8');
}

function auditGeneratedLinks() {
  const htmlFiles = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.html')) htmlFiles.push(full);
    }
  }
  walk(OUT_DIR);

  let checkedCount = 0;
  const errors = [];
  const hrefRe = /\bhref="([^"]*)"/g;

  for (const file of htmlFiles) {
    const content = fs.readFileSync(file, 'utf8');
    const relFile = toPosix(path.relative(OUT_DIR, file));
    const isShowcase = relFile === 'showcase/index.html';

    let match;
    while ((match = hrefRe.exec(content)) !== null) {
      const href = match[1];
      if (
        !href ||
        href.startsWith('#') ||
        href.startsWith('http://') ||
        href.startsWith('https://') ||
        href.startsWith('mailto:') ||
        href.startsWith('data:')
      ) {
        continue;
      }
      // Showcase contains embedded JSON/JS template code; only audit real relative links
      if (isShowcase && href !== '../') continue;

      const cleanPath = href.split('#')[0].split('?')[0];
      if (!cleanPath) continue;

      const resolved = path.resolve(path.dirname(file), cleanPath);
      checkedCount += 1;

      let exists = false;
      if (fs.existsSync(resolved)) {
        const st = fs.statSync(resolved);
        if (st.isFile()) exists = true;
        else if (st.isDirectory() && fs.existsSync(path.join(resolved, 'index.html'))) exists = true;
      }

      if (!exists) {
        errors.push(`${relFile}: broken internal link "${href}"`);
      }
    }
  }

  if (errors.length > 0) {
    throw new Error(`Internal link audit failed:\n  ${errors.join('\n  ')}`);
  }

  return { htmlFiles: htmlFiles.length, checkedCount };
}

function main() {
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, '.nojekyll'), '', 'utf8');

  const homeHtml = buildHomePage();
  fs.writeFileSync(path.join(OUT_DIR, 'index.html'), homeHtml, 'utf8');

  for (const page of DOC_PAGES) {
    const outDir = path.join(OUT_DIR, page.route);
    fs.mkdirSync(outDir, { recursive: true });
    const html = buildDocPage(page);
    fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
  }

  copyAndPatchShowcase();

  const { htmlFiles, checkedCount } = auditGeneratedLinks();
  console.log(
    `Built ${htmlFiles} HTML pages in _site/ (verified ${checkedCount} internal links, 0 broken).`
  );
}

main();
