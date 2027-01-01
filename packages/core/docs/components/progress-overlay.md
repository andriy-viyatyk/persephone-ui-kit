---
title: "Progress overlay"
summary: "Covers a panel or the whole page while something is running that the user has to wait for."
---

# Progress overlay

`import { showProgress } from "@persephone-ui/core";`

## Rules

- Cover as little as possible: the panel that gets its data, not the page.
- Nothing has to be covered when the user can go on. Then a spinner in the button, or a thin progress bar below the header of the panel, is enough.
- Work that takes less than 0.3 seconds shows nothing, so call it always. Until then nothing is covered: disable a button that must not be clicked twice, or set delay: 0.
- The text says what is going on: “Loading stations”. Not “Please wait”.
- Work that stops the page, such as reading a large file in one go, has to let the cover be drawn first: see “Work that stops the page”. Nothing turns or can be cancelled while it runs.
- Set value when it is known how much is left.
- Give work of more than a few seconds canCancel, and use signal, or else the button does nothing.
- showProgress says nothing about errors: it throws what the work throws. Catch it and call notify.

## Function, options and members

- `showProgress(work, { … })`: work is a promise, or an async function that gets a progress. Returns a promise with what the work returns. Work that asks the user something at its beginning has to be a function: then the overlay waits for the answer.
- `text`: What is going on.
- `over`: The panel to cover. Without it the whole page.
- `beside`: With over: other elements that can’t be used meanwhile, such as a toolbar above the panel. They aren’t covered, and can be used again when nothing runs over the panel any more.
- `delay`: How long the work may take until something is covered, in milliseconds: without it 300. With 0 it is covered at once, and doesn't fade in, for something that must not be used from now on.
- `onFocusLost`: At the end the focus goes back to what had it. This is called when nothing has it then, for example because the work has opened another page: give it to that.
- `canCancel`: Has a button to cancel. On the whole page Escape does it too.
- `.pk-progress-cover`: The element that lies over the panel or the page. It is put into the panel and has the focus when the panel had it: a page that closes something when the focus or a click goes elsewhere leaves this one out.
- `progress.text`: Set it to change the text.
- `progress.value`: From 0 to 1: shows a bar.
- `progress.signal`: For fetch, or signal.throwIfAborted() between two steps. The overlay stays until the work has ended.

## Types

```ts
function showProgress<T>(work: Promise<T> | ((progress: Progress) => Promise<T>), options: ProgressOptions): Promise<T>;

interface ProgressOptions {
    text: string;
    over?: HTMLElement;
    beside?: readonly HTMLElement[];
    delay?: number;
    canCancel?: boolean;
    onFocusLost?: () => void;
}

interface Progress {
    text: string;
    value: number | undefined;
    readonly signal: AbortSignal;
}
```

## Examples

### Over a panel

```html
<section class="pk-panel">
    <header class="pk-panel-header">
        <h3 class="pk-panel-title">Stations</h3>
        <button class="pk-icon-button pk-push" aria-label="Load again" title="Load again"><svg data-icon="refresh"></svg></button>
    </header>
    <div class="pk-panel-body">Lviv, airport<br>Lviv, university<br>Ternopil<br>Uzhhorod<br>Yaremche</div>
</section>
```

```js
const stations = root.querySelector(".pk-panel");
root.querySelector("button").onclick = () => {
    const load = new Promise((done) => setTimeout(done, 2500));
    showProgress(load, { text: "Loading stations", over: stations });
};
```

### Work that stops the page

The browser draws nothing while a script runs, so the work waits until the cover can be seen

```html
<section class="pk-panel">
    <header class="pk-panel-header">
        <h3 class="pk-panel-title">Measurements</h3>
        <button class="pk-button pk-push">Add up</button>
    </header>
    <div class="pk-panel-body">No sum yet</div>
</section>
```

```js
const panel = root.querySelector(".pk-panel");
async function addUp() {
    await new Promise((done) => setTimeout(done, 50)); // now the cover is there
    let sum = 0;
    for (let i = 0; i < 3e7; i++) sum += Math.sqrt(i);
    return sum;
}

root.querySelector("button").onclick = async () => {
    const sum = await showProgress(addUp, { text: "Adding up", over: panel, delay: 0 });
    root.querySelector(".pk-panel-body").textContent = "Sum: " + Math.round(sum);
};
```

### Over the page

With a bar, and a button to cancel

```html
<button class="pk-button" data-variant="primary"><svg data-icon="download"></svg>Download everything</button>
```

```js
async function download(progress) {
    for (let i = 1; i <= 40; i++) {
        progress.text = "Station " + i + " of 40";
        progress.value = i / 40;
        await new Promise((done) => setTimeout(done, 120));
        progress.signal.throwIfAborted();
    }
}

root.querySelector("button").onclick = async () => {
    try {
        await showProgress(download, { text: "Downloading", canCancel: true });
        notify("40 stations downloaded", { tone: "success" });
    } catch (error) {
        if (error.name === "AbortError") notify("Download cancelled");
        else notify("The download failed. Try again.", { tone: "danger" });
    }
};
```
