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
| 2026-12-30 | A tooltip is written as a normal `title`; one call, `startTooltips()`, shows all of them in the kit's look. Persephone attaches a tooltip to each element. | agent, approved |
| 2026-12-30 | No positioning library; Persephone has `@floating-ui/dom`. What we need of it is about 100 lines. | agent, approved |
| 2026-12-30 | An item of a menu has the same fields as `MenuItem` in Persephone, so that its menus can be passed on as they are. New is `danger`; `minor` is left out, because only a story used it. | agent, approved |
| 2026-12-30 | The highlighted item of a menu has the tint of a button under the mouse. Persephone fills it with the accent; then a red "Delete" can't be read. | agent, approved |
| 2026-12-30 | A menu closes before its action runs, so that a dialog opened by the action keeps the focus. In Persephone it is the other way round. | agent, approved |
| 2026-12-30 | The mouse may cross other items on its way into a submenu; Persephone closes the submenu at once. | agent, approved |
| 2026-12-30 | Menus and popovers have the colour of a panel in a light theme and are a little lighter in a dark one. In Persephone they always have the colour of a panel. | agent, approved |
| 2026-12-30 | The dialog is the native modal `<dialog>`; the browser makes the page behind it unusable. As in Persephone the page isn't darkened, and a click beside the dialog doesn't close it. | agent, approved |
| 2026-12-30 | A button of a dialog closes it, unless its `onClick` returns `false`; for a promise it waits and shows a spinner. In Persephone every dialog does this itself. | agent, approved |
| 2026-12-30 | In a dialog the main action is the last button. In Persephone it is the last one in forms and the first one in questions. | agent, approved |
| 2026-12-30 | A notification keeps the normal text colour, with the tone in ground, edge and icon. It has a button for an action, where in Persephone one clicks on the whole notification. Its time stops while the mouse is on it. | agent, approved |
| 2026-12-30 | `showProgress` can cover one panel; Persephone's always covers the window. The box is in the middle, in Persephone at the top. | agent, approved |
| 2026-12-30 | No `notifyProgress` and `addScreenLock`: a notification and `showProgress` do the same. | agent, approved |
| 2026-12-30 | `render-grid` is a copy that isn't changed here until `av-grid` moves in; what it gets wrong, a component avoids. | agent, approved |
| 2026-12-30 | A list has one look for the selected item: green while the list has the keyboard, grey otherwise, as in the Explorer. Persephone has three looks and two kinds of hover to choose from. | agent, approved |
| 2026-12-30 | A list searches by itself in an input of the page. In Persephone the page filters, and the list only marks what was found. | agent, approved |
| 2026-12-30 | In a list a click or Space selects, a double click or Enter opens. In Persephone Enter does the same as a click. | agent, approved |
| 2026-12-30 | A list keeps its selected value itself, as every component of the kit; in Persephone the page does. | agent, approved |
| 2026-12-30 | The selected item of a list that has the keyboard has a lighter edge, as in Persephone's file tree: it looks better. | user |
