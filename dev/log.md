# Log

What was done and when, newest first. One entry for each step that the user has approved; the details are in the commit
with the same title (`git log --grep "<title>"`).

## 2026-12-30

### Textarea that grows with its text or fills its container, and the View base class
- `Textarea`, the first component with a script, and `View`, the base class for the ones to come.
- The native `<textarea>` is no longer supported by `pk-input`.
- Examples in a story can have a `script`; the storybook runs the text that it shows.
- Compared with a native `<textarea>` over about 3,800 random edits. The value differs in one harmless case: a single
  empty line pasted into an empty field.

### Checkbox, radio button and switch
- Classes on native inputs, no script.
- They look the same with Persephone's `board-base.css` on the page, as long as the kit's stylesheet comes after it.

### Workspace with core package, storybook and the first components
- npm workspace, `core` package, storybook with Persephone's 8 themes, private GitHub repository.
- Theme variables, 111 icons, panel, button, icon button, input, field.
