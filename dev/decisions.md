# Decisions

What was decided and why, so that it isn't discussed or undone again. How things are built is in
[`docs/architecture.md`](../docs/architecture.md); here is only what one can't see there. New ones go to the end.

| Date | Decision | By |
|---|---|---|
| 2026-12-30 | The whole library is designed first, then boards use it, then Persephone moves over. | user |
| 2026-12-30 | Components are built one by one, and the user reviews each, so that look and behaviour can still change. | user |
| 2026-12-30 | The repository is private until the user makes it public. | user |
| 2026-12-30 | No icons `expand-all` and `collapse-all`: the user doesn't like them. `tree-expanded` and `tree-collapsed` take their place. Persephone still has the old ones. | user |
| 2026-12-30 | Never a native `<textarea>`: its resize handle looks bad. Always `Textarea`, which grows or fills its container. | user |
| 2026-12-30 | A checked mark is filled with the accent; Persephone draws only an outline. The switch has one size, between Persephone's two, that fits a row of 26 px. | agent, approved |
| 2026-12-30 | Checkbox for what is saved later, switch for what works at once. | agent, approved |
| 2026-12-30 | `Textarea` has no "ghost" variant: nothing in Persephone uses it any more. | agent, approved |
