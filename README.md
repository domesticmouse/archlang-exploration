# archlang-exploration
Exploring https://archlang.uk/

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
