---
title: "Your own components"
summary: "The base class View, how to change a component by extending it, and the functions that the components of the kit are made with."
---

# Your own components

Take the first of these that is enough: the options of a component; your own CSS for it; a class that extends it; a component of your own, made from others.

Use only `--pk-*` variables of the kit in your CSS, never `--_pk-*`. Classes and variables of your own get a prefix of your own, not `pk-`: a variable is inherited by everything in the
element, so a short name such as `--width` reaches also what doesn't know of it.

## A component of your own

Extend `View`: it has `root`, `mount`, `update` and `dispose` like all others.

```js
class Counter extends View {
    constructor(props = {}) {
        super(document.createElement("button"), props);
    }

    onMount() {
        this.root.className = "pk-button";
        this.listen(this.root, "click", () => this.update({ count: (this.props.count ?? 0) + 1 })); // ends with dispose
        const timer = setInterval(() => {}, 1000);
        this.own(() => clearInterval(timer)); // so does this
        this.onUpdate();
    }

    onUpdate() {
        this.root.textContent = `Clicked ${this.props.count ?? 0} times`;
    }
}
element.append(new Counter({ count: 3 }).mount());
```

- `onUpdate(changes)` gets only the options that are different now, and isn't called when there are none. `this.props` has them all.
- **When the user changes an option, write it into `this.props`**, before you call the function of the page: `this.props.value = value; this.props.onChange?.(value);`. `update` compares
  with it. Without that the page can't take the choice back.
- `isGiven("value")` says in `onUpdate` whether the page has given an option at all, also the same one, for something that you do “unless the page says it”.
- `isMounted` and `isDisposed` are for methods that the page calls at any time, and for what comes after an `await`. After the end `own` runs its function at once.

- Who makes a component puts the element that `mount()` returns into the page. What opens above the page does that by itself: `Popover`, `Menu`, `Dialog` and `Suggestions` need no
  `mount()`, and `notify` neither. A class of yours that opens above the page calls `this.mount()` in its constructor for that.

## Extend a list

`showItem(row, item)` is called whenever a row is drawn, also in a [Tree](components/tree.md). Here a list of files shows which ones are changed:

```js
class FileList extends List {
    showItem(row, item) {
        super.showItem(row, item); // whether it is selected
        row.classList.toggle("my-changed", item.isChanged ?? false);
    }
}
const files = new FileList({ label: "Files", items: [{ value: "a", label: "tides.csv", isChanged: true }, { value: "b", label: "notes.md" }] });
element.append(files.mount());
```

Other methods to override, each with `super` for the usual case:

| | |
|---|---|
| `pick(index, event)` | A click or Space on the item `this.shown[index]`. `event.ctrlKey` and `event.shiftKey` say what was held. Not called for Enter |
| `enter(index, event)` | Enter: selects the item and calls `openItem` |
| `openItem(item)` | A double click, after both of its clicks have called `pick`; and Enter. In a tree it opens and closes a branch |
| `handleKey(event)` | A key in the list. Returns whether it means something. `this.active` is where the keyboard is: when it is another one after `super`, an arrow or a letter has moved it |
| `isSelectedAt(index)` | Whether a row is selected, when your class has a selection of its own. When the focus comes back, the keyboard is then at a selected row, and not at one that Ctrl and a click have taken out |
| `isGone(item)` | For a list that also hides rows: whether an item that was shown doesn't exist any more. Then the row that the keyboard goes on from is outlined |
| `iconOf(item)` | The icon, asked for when the row is drawn. For a long list with icons that are elements; return the same element for the same item |
| `draggedWith(item)` | What is dragged together with the item, itself included |
| `staysOpen(branch)` | In a tree: a branch that can't be closed, such as the folder that holds all others. It has no arrow; beside others that have one, the place for it stays |
| `expandedChanged()` | In a tree: the user has opened or closed something. `this.isOpen(item)`, `this.isBranch(item)`, `this.isIn(item, branch)` and `this.itemWith(value)` say how it is now |
| `isMatch(index)` | When `find` also shows rows that don't match themselves, as a tree does with the folders around what it has found: whether this one matches. The keyboard goes to such a row, and Enter takes it |
| `wordsOf(text)`, `find(words)` | What to mark in the labels, and the items that a search shows: `words` are those of the search in small letters, none without a search, and it returns an array of items. In a tree that is flat too, with the branches around what was found, each before its items. When they depend on something of your own, call `refresh()` after a change of it |
| `isOpen(item)` | In a tree: whether a branch is open. Its arrow shows this too, so override it when your `find` shows items in a branch that would be closed |

### Branches that only open

A click on a branch opens and closes it, and only what is in it can be selected:

```js
class Folders extends Tree {
    pick(index, event) {
        const item = this.shown[index];
        if (!this.isBranch(item)) super.pick(index, event);
        else if (event.detail < 2) super.openItem(item); // not again for the second click of a double click
    }

    enter(index, event) {
        const item = this.shown[index];
        if (this.isBranch(item)) super.openItem(item);
        else super.enter(index, event);
    }

    openItem(item) {
        if (!this.isBranch(item)) super.openItem(item);
    }
}
const folders = new Folders({ label: "Sessions", items: [{ value: "north", label: "North", items: [{ value: "tides", label: "Tides" }] }] });
element.append(folders.mount());
```

### A list that means something else

`List`, `MultiList` and `Tree` are for choosing. When a click means something else, extend `ListBase`, which has the rows, the keyboard, the search, the context menu and dragging, and
leaves two methods to you: `showItem(row, item)`, what is seen of the choice, and `pick(index, event)`, a click, Space or Enter. Here every item is wanted, not wanted, or neither:

```js
class WishList extends ListBase {
    wishes = new Map();

    pick(index) {
        const { value } = this.shown[index];
        this.wishes.set(value, { "": "yes", yes: "no", no: "" }[this.wishes.get(value) ?? ""]);
        this.redraw({ rows: [index] });
        this.props.onChange?.(value, this.wishes.get(value));
    }

    showItem(row, item) {
        row.dataset.wish = this.wishes.get(item.value) ?? ""; // .my-wishes [data-wish="no"] .pk-list-label { text-decoration: line-through; }
    }
}
const wishes = new WishList({ label: "Topics", items: [{ value: "wind", label: "Wind" }, { value: "waves", label: "Waves" }], onChange: (topic, wish) => console.log(topic, wish) });
element.append(wishes.mount());
```

- **Write every state each time, also that it isn't there.** Rows are used again for other items while the list scrolls.
- The keyboard has a place by itself: when its item is gone, it is at the next one.
- In a row, `.pk-list-label` is the text, `.pk-list-icon` the icon, `.pk-list-trailing` what is at its right end.
- Something of your own in a selected row needs the colour `--pk-selected-text` while the list has the keyboard: `.pk-list:focus-within [aria-selected="true"] .my-mark`. An icon of the kit, or one with `currentColor`, has it by itself.

## Something of your own that opens above the page

Mostly a [Popover](components/popover.md) is enough, whose `content` may be a function or a component. When it should look or close in another way, extend `Popover`, `Menu`, or what both are made from,
`Floating`: it opens beside a button, an element or a point, stays there, closes with Escape or a press somewhere else, and gives the focus back. Without a method of yours it never takes the focus.

```js
class Legend extends Floating {
    kind = "dialog"; // or "menu": what its button says to a screen reader

    constructor(props) {
        super(document.createElement("div"), props);
        this.mount();
    }

    onMount() {
        super.onMount();
        this.root.className = "pk-floating my-legend"; // .my-legend { padding: var(--pk-padding); }
    }

    beforeOpen() {
        this.root.textContent = this.props.text();
    }
}
const button = document.createElement("button");
button.className = "pk-button";
button.textContent = "Legend";
element.append(button);
const legend = new Legend({ button, placement: "bottom-end", text: () => "● measured  ○ calculated" });
```

It has the options `button`, `placement`, `onOpen`, `onClose(reason)` and `within`, and `open(at?)`, `close()`, `cancel()`, `toggle(at?)` and `isOpen`, as a popover. To override, each with `super` for
the usual case where there is one:

| | |
|---|---|
| `beforeOpen()` | It is in the page, but not shown yet: the moment to fill it |
| `onShown()` | It is shown, but doesn't have its place yet: for what has to be measured in the page |
| `afterOpen(byKeyboard)` | It has its place: the moment to take the focus, with `this.root.focus()`. `byKeyboard` when a key has opened it |
| `onPlace(placement)` | Where it stands now, perhaps on the other side because of the room |
| `onClosed()` | It is closed, and out of the page |
| `cancel()`, `closeByPress()` | The user wants to close it, with Escape or its button, or with a press somewhere else, on `target`, its argument. Without `super` it stays; `closeByPress` returns whether it is closed |
| `gap`, `shift` | Pixels between it and what it stands at, and along its edge |

`this.anchor` is what it is open at, `this.end(reason)` closes it with a reason, and `this.closeForTab()` closes it so that Tab goes on from the button.

## What the components are made with

Exports of `@persephone-ui/core`, for a component that should behave like those of the kit:

| | |
|---|---|
| `showLabel(element, label, onClick)` | The option `label`, an element or a text, as the name for a screen reader. Returns a function that ends it |
| `setAttribute(element, name, value)` | `undefined` takes the attribute away |
| `tooltipOf(tooltip)` | What to show for the option `tooltip` of an item, a text or a function (`ItemTooltip`): `setTooltip(row, () => tooltipOf(item.tooltip))` |
| `searchWords(text)`, `hasWords(text, words)` | A search as in all lists: all words, in any order, small or capital letters |
| `focusToGiveBack(button?)` | What has to get the focus back from something that opens now: what has it, or the text in which the user was writing before they pressed a button; not when they pressed another field, a list or a grid. With `button`, the button of what opens, also a grid, a list or a tree that had it |
| `hasLostFocusToOpener(root, button)` | When something closes: it had the focus until the user pressed its button to close it, so the focus is still to be given back |
| `restoreFocus(element)` | Gives the focus back without opening a tooltip |
| `isRestoringFocus()` | The focus comes back from something that was closed: a field that opens a list when it gets the focus doesn't open it now |
| `isBehindLayers(element)`, `hasLayerAbove(layer)` | Whether something open lies above it: then Escape and other keys aren't for it |
| `addLayer(layer)`, `removeLayer(layer)` | Something of your own that lies above the page: Escape and a press beside it close it in the right order. `Layer` in the types says what it needs. With `focusBefore`, what the focus goes back to when it closes, a dialog that lies above it and stays open takes that over |
| `keepOnTop(element)` | Keeps an element above everything, also above a dialog that opens later, for example the sign that a recording runs. Returns a function that ends it |
| `isCtrlKey(event, "f")` | Ctrl+F, on a Mac Cmd+F, also on a keyboard with other letters, such as a Ukrainian one |
| `openDetails(element)` | Opens every `<details>` around a place, before you scroll to it |
| `swallowSecondClick(event)` | Something closes with a click: the second click of a double click doesn't hit what was behind it |
| `CLEAR_EVENT` | Comes to an input before its x empties it. A component with a value of its own calls `preventDefault()` and clears that |
| `showArrow(row, icon)` | The arrow in front of the text in a row of a list, or its empty place with “nothing” |
| `RowDrag` | Dragging rows, for a list that isn't a `List`. Its second argument says what the rows are: `DragRows` in the types |
| `widestRow(items, hasCheckbox?)` | An invisible element as wide as the longest item: above a list in a [Popover](components/popover.md) it makes the popover wide enough |
