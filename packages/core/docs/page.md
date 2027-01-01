---
title: "Build a page"
summary: "Layouts with panels, forms, loading and errors, and a finished page with a list, details and a grid to start from."
---

# Build a page

Which layout fits, and where things stand in it: [design.md](design.md). Here is how to write it.

## The frame

`.pk-page` is the ground: a column of panels with the right gaps. Its padding is part of its height, so a page as high as the window needs little more:

```html
<body>
    <div class="pk-page my-page">
        <section class="pk-panel">
            <header class="pk-panel-header"><h1 class="pk-panel-title">Weather</h1></header>
        </section>
        <div class="my-columns">
            <section class="pk-panel my-list"></section>
            <section class="pk-panel my-details"></section>
        </div>
    </div>
</body>
```

```css
html, body { height: 100%; margin: 0; }
.my-page { height: 100%; }
.my-columns { display: flex; flex: 1; gap: var(--pk-gap-panels); min-height: 0; }
.my-list { width: 260px; }
.my-details { flex: 1; min-width: 0; }
```

- **`min-height: 0` and `min-width: 0`** on everything that takes the room that is left. Without them a list or a grid makes the page higher instead of scrolling.
- A [Splitter](components/splitter.md) between two panels makes the width adjustable. It lies in the `gap` of the container and doesn't make it larger.
- A list, tree or grid lies in a `pk-panel-body` with `data-flush`, or right in the panel in an element with `flex: 1; min-height: 0`.
- Several lists in a sidebar: [PanelStack](components/panel-stack.md). More tools in little room: a [Toolbar](components/toolbar.md) with `data-size="small"`.

## A narrow window

A board beside other things is often only 400 pixels wide. Look at every view there, and with long texts of another language.

```css
@media (width < 600px) {
    .my-columns { flex-direction: column; }
    .my-list { flex: 0 0 200px !important; width: auto; } /* !important: a Splitter has written its size there */
    .my-columns > .pk-splitter { display: none; }
}
```

- To show only one of two panels, give the other one `hidden`; its splitter goes with it. The one that is left needs `flex: 1 !important` when it is the one that the splitter resizes.
- A grid shows [fewer columns](../../av-grid/docs/columns.md#fewer-columns-in-a-narrow-window).
- A [toolbar](components/toolbar.md) takes a second line, unless you write `flex-wrap: nowrap`.
- Two months of a [dual calendar](../../dates/docs/components/dual-calendar.md) need `orientation: "auto"`. The fields for dates and the filters of the grid have it.

## A panel with nothing to show

A list has `empty`. Any other panel, for example before a file is open, or when it can't be read:

```html
<div class="pk-panel-body my-empty">
    <strong>No file is open</strong>
    <span>Open a table, or drop one here.</span>
    <button class="pk-button">Open a file</button>
</div>
```

```css
.my-empty { display: flex; flex: 1; flex-direction: column; align-items: center; justify-content: center; gap: var(--pk-gap); color: var(--pk-text-muted); text-align: center; }
.my-empty[hidden] { display: none; } /* otherwise display: flex wins */
.my-empty > strong { color: var(--pk-text-strong); }
```

## A form

```html
<div class="pk-panel-body" style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px var(--pk-padding); align-items: start">
    <label class="pk-field">
        <span class="pk-field-label">Name</span>
        <input class="pk-input" value="Harbour">
    </label>
    <div class="pk-field">
        <span class="pk-field-label">Units</span>
    </div>
    <div style="grid-column: 1 / -1; display: flex; gap: var(--pk-gap)">
        <button class="pk-button" data-variant="primary">Save</button>
        <button class="pk-button">Cancel</button>
    </div>
</div>
```

```js
const field = root.querySelector("div.pk-field");
field.append(
    new Select({
        label: field.firstElementChild,
        value: "metric",
        items: [{ value: "metric", label: "Metric" }, { value: "imperial", label: "Imperial" }],
    }).mount(),
);
```

A native input lies in a `<label class="pk-field">`; a component of the kit in a `<div class="pk-field">`, and gets the element of the label.

An error is the same for both: a `<span class="pk-field-error">` as the last thing in the field, and the field itself marked, with `aria-invalid="true"` on an input and
`update({ invalid: true })` on a component. It says what to do. Check when the user presses the main button, and then with every change:

```html
<div class="pk-field"><span class="pk-field-label">Station</span></div>
<button class="pk-button" data-variant="primary">Save</button>
```

```js
const field = root.querySelector(".pk-field");
const error = Object.assign(document.createElement("span"), { className: "pk-field-error", textContent: "Choose a station" });
const station = new Select({ label: field.firstElementChild, items: [{ value: "harbour", label: "Harbour" }], onChange: () => check() });
field.append(station.mount());

function check() {
    const isRight = station.value !== null;
    station.update({ invalid: !isRight });
    if (isRight) error.remove();
    else field.append(error);
    return isRight;
}
root.querySelector("button").onclick = () => check() && save();
```

- A form in a [dialog](components/dialog.md): the main button is one of `buttons`, and its `onClick` returns `false` while something is wrong. Make a new dialog for each time, or empty the fields yourself.
- A number: `<input class="pk-input" inputmode="decimal">`, and check it. `calculate(text)` of [advanced](../../advanced/docs/index.md#sums) reads "1200*1.2" too. [Number range](../../advanced/docs/components/number-range.md) is only for filters.
- Yes or no: a [checkbox](components/checkbox.md) in a form with “Save”, a [switch](components/switch.md) for what works at once.

## What happens meanwhile

| | |
|---|---|
| Something runs, and nothing else can be done | `await showProgress(promise, { text: "Sending", over: panel })`: [progress overlay](components/progress-overlay.md) |
| Something runs beside it | a [spinner](components/spinner.md) or a [progress bar](components/progress.md) in the header of its panel |
| A list is loading or empty | its options `loading` and `empty` |
| It has worked, or not | `notify("Saved", { tone: "success" })`, `notify("Couldn't be saved: …", { tone: "danger" })`: [notification](components/notification.md) |
| A question | `if (await ask({ title: "Delete “Harbour”?", action: "Delete", danger: true })) …`: [dialog](components/dialog.md) |

## A finished page

A list, details with tags and actions, and a grid. It needs `av-grid` too.

```html
<style>
    .stations { height: 560px; }
    .stations-columns { display: flex; flex: 1; gap: var(--pk-gap-panels); min-height: 0; }
    .stations-list { width: 240px; }
    .stations-details { flex: 1; min-width: 0; }
    .stations-grid { flex: 1; min-height: 0; }
</style>
<div class="pk-page stations">
    <section class="pk-panel">
        <header class="pk-panel-header">
            <h1 class="pk-panel-title">Weather stations</h1>
            <button class="pk-button pk-push" data-action="reload"><svg data-icon="refresh"></svg>Reload</button>
            <button class="pk-button" data-variant="primary" data-action="add"><svg data-icon="plus"></svg>Add station</button>
        </header>
    </section>
    <div class="stations-columns">
        <section class="pk-panel stations-list">
            <header class="pk-panel-header"><h2 class="pk-panel-title">Stations</h2><span class="pk-tag"></span></header>
            <div class="pk-panel-body" data-flush></div>
        </section>
        <section class="pk-panel stations-details">
            <header class="pk-panel-header">
                <h2 class="pk-panel-title"></h2>
                <label class="pk-input pk-push" style="width: 200px">
                    <svg data-icon="search"></svg>
                    <input type="search" placeholder="Search" aria-label="Search in the measurements">
                </label>
                <button class="pk-icon-button" data-variant="danger" data-action="delete" title="Delete" aria-label="Delete"><svg data-icon="delete"></svg></button>
            </header>
            <div class="stations-grid"></div>
        </section>
    </div>
</div>
```

```js
const $ = (selector) => root.querySelector(selector);
let stations = ["Harbour", "Lighthouse", "Castle", "Airport"].map((name) => ({ value: name, label: name, icon: "globe" }));
const measurementsOf = (station) =>
    Array.from({ length: 500 }, (_, i) => ({
        id: `${station} ${i}`,
        day: addDays("2026-01-01", i % 365),
        temperature: ((i * 7) % 30) - 5,
        sky: ["clear", "clouds", "rain"][i % 3],
    }));

const grid = AVGrid.create($(".stations-grid"), {
    rows: [],
    columns: [
        { key: "day", name: "Day", width: 120, displayFormat: "date" },
        { key: "temperature", name: "°C", width: 90, dataType: "number" },
        { key: "sky", name: "Sky", width: "100%" },
    ],
    filterBar: true,
});

const list = new List({
    label: $(".stations-list h2"),
    items: stations,
    empty: "No stations yet",
    onChange: show,
    menu: (item) => (item ? [{ label: "Delete", icon: "delete", danger: true, onClick: () => remove(item.value) }] : []),
});
$(".stations-list .pk-panel-body").append(list.mount());
$(".stations-list").after(new Splitter({ label: "Width of the list", size: 240, min: 140, minOther: 300 }).mount());

function show(name) {
    $(".stations-details h2").textContent = name ?? "Nothing selected";
    $("[data-action=delete]").disabled = !name;
    $(".stations-list .pk-tag").textContent = stations.length;
    grid.setRows(name ? measurementsOf(name) : []);
}

async function remove(name) {
    if (!(await ask({ title: `Delete “${name}”?`, text: "Its measurements are deleted too.", action: "Delete", danger: true }))) return;
    stations = stations.filter((station) => station.value !== name);
    list.update({ items: stations, value: stations[0]?.value ?? null });
    show(list.value);
    notify(`“${name}” deleted`);
}

$("[data-action=delete]").onclick = () => remove(list.value);
$("[data-action=reload]").onclick = () =>
    showProgress(new Promise((done) => setTimeout(done, 800)), { text: "Loading", over: $(".stations-details") });
$("[data-action=add]").onclick = async () => {
    const name = await askText({
        title: "Add a station",
        label: "Name",
        action: "Add",
        check: (text) => (stations.some(({ value }) => value === text) ? "This name is already there" : text ? undefined : "Give it a name"),
    });
    if (!name) return;
    stations = [...stations, { value: name, label: name, icon: "globe" }];
    list.update({ items: stations, value: name });
    show(name);
};
$("input").oninput = (event) => grid.update({ searchString: event.target.value });

list.update({ value: "Harbour" });
show("Harbour");
fillIcons(root);
```
