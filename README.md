# archlang-exploration
Exploring https://archlang.uk/

**Live documentation site:** https://domesticmouse.github.io/archlang-exploration/ (interactive floor-plan showcase: https://domesticmouse.github.io/archlang-exploration/showcase/)

## Evaluation

- [docs/showcase/index.html](docs/showcase/index.html) — interactive visual showcase of ArchLang capabilities (`.arch` code, explanations, live SVG/PNG floorplans, themes, multi-storey views, and QA loop; rebuild with `node docs/showcase/build.mjs`)
- [docs/tutorial.md](docs/tutorial.md) — step-by-step tutorial on how this repo was created (skills, workspace MCP plugin, `/wayfinder` workflow, ArchLang S1–S4 experiments, and visual showcase)
- [docs/evaluation.md](docs/evaluation.md) — final practitioner & agent-DSL verdict (`2 Green`, `6 Amber`, `0 Red`; CLI-first schematic authoring ready with mandatory PNG review)
- [docs/rubric.md](docs/rubric.md) — 8-dimension rubric, hard gates, and S1–S4 scenario ladder
- [docs/research/archlang-spec-and-surface.md](docs/research/archlang-spec-and-surface.md) — `v1.71.1` spec & CLI-vs-MCP surface audit
- [experiments/](experiments/) — S1–S4 `.arch` sources, rendered previews, exports, MCP bake-off metrics, and scorecards

## Instructions

1. Run: npx -y skills add ChanMeng666/archlang --yes
2. Run: npx -y @chanmeng666/archlang spec   (read it before writing anything)
3. Write my floor plan as plan.arch from this brief: <describe rooms, areas, adjacencies>
4. Run: npx -y @chanmeng666/archlang compile plan.arch -o plan.svg --json
   then describe plan.arch --json, validate plan.arch --strict --json (same prefix); fix, recompile
5. Run: npx -y @chanmeng666/archlang finish plan.arch, then compile again to export.

Starting from a photo or PDF? Read https://archlang.uk/from-an-image. To change one room without moving the others, use `impact --lock` (https://archlang.uk/edit-one-room).

## Design brief

```text
Design a studio flat of about 35 m² for one person. It needs one main living/sleeping room, a separate bathroom, and a small entrance hall with the front door. Put a kitchenette along one wall of the main room. The main room needs at least one window.
```
