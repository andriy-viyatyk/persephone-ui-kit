# persephone-ui-kit

Read [`docs/architecture.md`](docs/architecture.md) before you change code. [`docs/plan.md`](docs/plan.md) has the state
of the work.

## How we work

- **One component at a time.** Build it, look at it in the storybook, show it to the user, change it until they are
  content, then mark it in the plan. Don't start the next one before that.
- **Look at it in a browser** in the themes Persephone, Persephone Light and Monokai before you show it. Monokai has an
  accent that is almost grey and finds most mistakes with colours.
- **Persephone is the source of requirements.** Before you build a component, read its counterpart in
  `C:\projects\persephone\src\renderer\uikit` and where it is used. Carry over what it can do, not its look.
- Persephone and av-grid are read-only from here until their step in the plan.
- **Only own code.** Code comes from Persephone, av-grid or this repository. Never copy from a UI kit made for a
  customer, and never name a customer here.
- Invented data only in examples.
- Commit, push and publish only when the user asks.
