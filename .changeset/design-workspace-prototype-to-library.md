---
"@dextinity/agent-features": patch
---

Iterate on designs in the Workbench prototypes first, and bring them into the library once the designer agreed

The `design-workspace` skill now tells agents to build an idea in a prototype or on the canvas while the designer is still trying it out, and to leave the library unchanged in that step. Once they judge the result settled, agents ask the designer whether it can go into the library and list which components, page types and patterns would change. After the designer agreed, they move it into its component, page type or pattern and switch the prototype to the library version.
