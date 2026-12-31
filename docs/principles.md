# What belongs in the kit

Read this before you add anything to a component: an option, a state, a class. The kit is for many applications; Persephone is only the first.
Its components are building blocks, and a building block stays small enough to be understood, combined and changed. So the question isn't "does somebody need
this?" but "what is it for, and is this the place?" (user, 2026-12-31)

## First: what is it for?

Say what the user of the application gets from it, without naming the application or the page. Then find two uses in applications of another kind: a shop, a
mail program, an admin page. If you can't, it is specific, however useful it is in the one place where it is missing.

## Then: the first of these that is enough

1. **Nothing in the kit.** The page can do it with what is there: put two components together, set a variable, use its own class. Do it there.
2. **A way to reach it.** The page wants another look, and can't get at the part or doesn't know the state. Give the part a class or the state an attribute.
3. **A hook.** The page wants other behaviour or content. Give it a function to decide or to draw with, or a method that a class of its own can override.
4. **A component made from the basic one.** Many need it, but most users of the basic one don't. The basic one stays as it is, and the richer one extends or
   contains it. Who wants less takes the basic one; who wants something else builds on it too.
5. **An option of the component.** Only what most applications would expect of it, and what stays small.

A wish of one application ends at 1, 2 or 3. It never becomes an option.

## Which package

- **`core`** holds the basic components: general, flexible, easy to change from outside. Nothing in it is there only for one richer component.
- **`advanced`** holds what is made from them and does more: several basic components in one, or a basic one with rich functionality.
- **A package of its own** is for what is large and complicated, or brings a third-party library with it, such as `av-grid` and `markdown-viewer`.

A package uses only what `core` exports, as any application would. If that isn't enough, `core` lacks a hook or a base class, and others will miss it too: so
`advanced` is also the test of whether the basic components are flexible enough. Never reach into the source of `core` instead.

## How to do each

**A way to reach it**

- Every part that one could want to style has a class, `pk-list-label`, and every state is an attribute, on the part or above it: the one that HTML or ARIA has
  (`disabled`, `aria-selected`, `aria-expanded`), else `data-…`.
- An item has a `name`, written as `data-name`, so that the page, tests and agents find one of many without knowing the elements of the component.
  A part that the component draws by itself, and that one presses or reads, has a fixed one. The rule and the list: [`testing.md`](../packages/core/docs/testing.md).
- While the user drags something, its element has `data-dragging`: frames below the mouse leave it alone then (`dragging.css`).
- Parts and states are named after what they are, not after how they look or who needs them.
- They are a promise, like an option: they are listed on the page of the component, and renaming one is **Breaking** in the changelog. What isn't listed isn't promised.
- Selectors stay as weak as they can be, so that a rule of the page wins without tricks.

**A hook**

- It covers a kind of wish and not a single one: "the page may change a row when it is drawn", not `secondLabelColor`.
- It is named after what it decides (`canDrop`, `loadItems`), gets the item and what is known at that moment, and gives back the answer.
- Without it the component works as before. The usual case never needs one.
- For behaviour that a class overrides: a `protected` method with one job. Base classes are exported when the first one outside of the kit needs them, and are
  documented from then on.
- A hook for one use is a guess. Look for a second one before you decide on its form.

**A component made from another**

- The basic one knows nothing of the richer one: no `if` for it. The richer one goes into `advanced`, see above.
- `ListBase` is the example: `List` selects one item, `MultiList` several, `Tree` and `CategoryList` work out their rows themselves.

## Signs that a component has become too much

- An option that works only together with another, or that switches off a part of the component.
- An option that only one place uses.
- A condition that asks which kind of use this is.
- Its page can't say in one sentence what it is for.

Then stop and divide it, before the next thing is added.

## Write it down

When a wish was turned down or solved in another way, and somebody could ask for it again, add a line to [`dev/decisions.md`](../dev/decisions.md): the wish,
what it became, and why.
