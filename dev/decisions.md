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
| 2026-12-30 | The toolbar has no arrow keys, only Tab: the toolbars of Persephone have none either, only the one in its storybook. So it needs no script. | agent, approved |
| 2026-12-30 | A toolbar that is too narrow takes a second row, so that nothing gets out of reach. Persephone cuts it off. | agent, approved |
| 2026-12-30 | `data-size="small"` on a toolbar makes everything in it small. It changes the variables `--pk-height` and others, so every new control has to be made from them. | agent, approved |
| 2026-12-30 | The spinner is the turning icon of Persephone, not a ring. | user |
| 2026-12-30 | A tag has one look and one size; Persephone has "filled" and "outlined" in two sizes. | agent, approved |
| 2026-12-30 | The progress bar has the accent; Persephone's is blue. | agent, approved |
