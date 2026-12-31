---
title: "Your own components"
summary: "The base class View, how to change a component by extending it, and the functions that the components of the kit are made with."
---

# Your own components

Take the first of these that is enough: the options of a component; your own CSS for it; a class that extends it; a component of your own, made from others.

Use only `--pk-*` variables in your CSS, and classes with a prefix of your own, not `pk-`.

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
| `pick(index, event)` | A click or Space on the item `this.shown[index]`. `event.ctrlKey` and `event.shiftKey` say what was held |
| `open(item)` | A double click or Enter |
| `handleKey(event)` | A key in the list. Returns whether it means something. `this.active` is where the keyboard is: when it is another one after `super`, an arrow or a letter has moved it |
| `iconOf(item)` | The icon, asked for when the row is drawn. For a long list with icons that are elements; return the same element for the same item |
| `draggedWith(item)` | What is dragged together with the item, itself included |
| `staysOpen(branch)` | In a tree: a branch that can't be closed, such as the folder that holds all others. It has no arrow |
| `expandedChanged()` | In a tree: the user has opened or closed something. `this.isOpen(item)`, `this.isBranch(item)`, `this.isIn(item, branch)` and `this.itemWith(value)` say how it is now |
| `isMatch(index)` | When `find` also shows rows that don't match themselves, as a tree does with the folders around what it has found: whether this one matches. The keyboard goes to such a row, and Enter takes it |
| `wordsOf(text)`, `find(words)` | What to mark in the labels, and the items that a search shows. When they depend on something of your own, call `refresh()` after a change of it |

- **Write every state each time, also that it isn't there.** Rows are used again for other items while the list scrolls.
- The keyboard has a place by itself: when its item is gone, it is at the next one.
- In a row, `.pk-list-label` is the text, `.pk-list-icon` the icon, `.pk-list-trailing` what is at its right end.

## What the components are made with

Exports of `@persephone-ui/core`, for a component that should behave like those of the kit:

| | |
|---|---|
| `showLabel(element, label, onClick)` | The option `label`, an element or a text, as the name for a screen reader. Returns a function that ends it |
| `setAttribute(element, name, value)` | `undefined` takes the attribute away |
| `searchWords(text)`, `hasWords(text, words)` | A search as in all lists: all words, in any order, small or capital letters |
| `focusToGiveBack(button?)` | What has to get the focus back from something that opens now: what has it, or the text in which the user was writing before they pressed the button |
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
