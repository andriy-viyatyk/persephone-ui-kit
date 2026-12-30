import { ask, List, Menu, MultiSelect, notify, Select, showProgress, Splitter, Textarea } from "@persephone-ui/core";
import { el } from "./dom.js";

/** All components together, to judge the look of a whole page. */
export function samplePage(): HTMLElement {
    const page = el("div", "sb-sample");
    page.innerHTML = `
<section class="pk-panel">
    <header class="pk-panel-header">
        <h1 class="pk-panel-title">Rest client</h1>
        <label class="pk-input pk-push">
            <svg data-icon="search"></svg>
            <input type="search" placeholder="Find a request" aria-label="Find a request">
        </label>
        <button class="pk-button"><svg data-icon="folder-open"></svg>Open</button>
        <button class="pk-button" data-variant="primary"><svg data-icon="save"></svg>Save</button>
        <button class="pk-icon-button" aria-label="Settings" title="Settings"><svg data-icon="settings"></svg></button>
    </header>
</section>
<div class="sb-sample-columns">
    <section class="pk-panel sb-sample-list">
        <header class="pk-panel-header">
            <h2 class="pk-panel-title">Requests</h2>
            <span class="pk-tag">5</span>
            <button class="pk-icon-button pk-push" aria-label="Collapse all" title="Collapse all"><svg data-icon="tree-collapsed"></svg></button>
            <button class="pk-icon-button" aria-label="Add" title="Add"><svg data-icon="plus"></svg></button>
        </header>
        <div class="pk-panel-body" data-flush></div>
    </section>
    <div class="sb-sample-right">
        <section class="pk-panel">
            <header class="pk-panel-header">
                <h2 class="pk-panel-title">Get weather</h2>
                <button class="pk-icon-button pk-push" aria-label="Duplicate" title="Duplicate"><svg data-icon="duplicate"></svg></button>
                <button class="pk-icon-button" data-variant="danger" aria-label="Delete" title="Delete"><svg data-icon="delete"></svg></button>
            </header>
            <div class="pk-panel-body sb-sample-form">
                <label class="pk-field sb-sample-wide">
                    <span class="pk-field-label">Address</span>
                    <input class="pk-input" value="https://api.example.com/weather?city=Lviv">
                </label>
                <div class="pk-field" id="sample-method">
                    <span class="pk-field-label">Method</span>
                </div>
                <div class="pk-field" id="sample-log">
                    <span class="pk-field-label">Write into the log</span>
                </div>
                <label class="pk-field">
                    <span class="pk-field-label">Timeout, seconds</span>
                    <input class="pk-input" value="soon" aria-invalid="true">
                    <span class="pk-field-error">Use a number, for example 30.</span>
                </label>
                <label class="pk-field">
                    <span class="pk-field-label">Token</span>
                    <input class="pk-input" placeholder="None">
                    <span class="pk-field-hint">Sent as a Bearer token.</span>
                </label>
                <fieldset class="pk-choices" data-layout="row">
                    <legend class="pk-field-label">Answer</legend>
                    <label class="pk-choice"><input type="radio" class="pk-radio" name="sample-answer" checked>JSON</label>
                    <label class="pk-choice"><input type="radio" class="pk-radio" name="sample-answer">Text</label>
                </fieldset>
                <fieldset class="pk-choices" data-layout="row">
                    <legend class="pk-field-label">Options</legend>
                    <label class="pk-choice"><input type="checkbox" class="pk-checkbox" checked>Follow redirects</label>
                    <label class="pk-choice"><input type="checkbox" class="pk-checkbox">Send cookies</label>
                </fieldset>
                <div class="pk-field sb-sample-wide" id="sample-body">
                    <span class="pk-field-label">Body</span>
                </div>
                <div class="sb-sample-actions sb-sample-wide">
                    <div class="pk-split-button">
                        <button class="pk-button" data-variant="primary"><svg data-icon="run"></svg>Send</button>
                        <button class="pk-button" data-variant="primary" aria-label="More ways to send" title="More ways to send" aria-haspopup="menu"><svg data-icon="chevron-down"></svg></button>
                    </div>
                    <button class="pk-button">Copy as cURL</button>
                    <button class="pk-button" data-variant="quiet">Reset</button>
                </div>
            </div>
        </section>
        <section class="pk-panel sb-sample-response">
            <header class="pk-panel-header">
                <h2 class="pk-panel-title">Response</h2>
                <span class="pk-tag" data-tone="success">200 OK</span>
                <div class="pk-segments pk-push" role="radiogroup" aria-label="Show">
                    <label><input type="radio" name="sample-show" checked>Body</label>
                    <label><input type="radio" name="sample-show">Headers</label>
                </div>
                <button class="pk-icon-button" aria-pressed="true" aria-label="Wrap lines" title="Wrap lines"><svg data-icon="wrap-text"></svg></button>
                <button class="pk-icon-button" aria-label="Copy" title="Copy"><svg data-icon="copy"></svg></button>
            </header>
            <pre class="pk-panel-body">{
    "city": "Lviv",
    "temperature": -2,
    "wind": { "speed": 14, "from": "NW" }
}</pre>
        </section>
    </div>
</div>`;
    const body = page.querySelector("#sample-body")!;
    const label = body.querySelector<HTMLElement>(".pk-field-label")!;
    body.append(new Textarea({ label, minRows: 2, maxRows: 6, value: '{ "days": 7,\n  "units": "metric" }' }).mount());
    const field = (id: string) => {
        const element = page.querySelector(id)!;
        return { element, label: element.querySelector<HTMLElement>(".pk-field-label")! };
    };
    const method = field("#sample-method");
    method.element.append(
        new Select({
            label: method.label,
            value: "GET",
            items: ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"].map((name) => ({ value: name, label: name })),
        }).mount(),
    );
    const log = field("#sample-log");
    log.element.append(
        new MultiSelect({
            label: log.label,
            placeholder: "Nothing",
            selectAll: true,
            value: ["Address", "Status"],
            items: ["Address", "Headers", "Body", "Status", "Time"].map((name) => ({ value: name, label: name })),
        }).mount(),
    );
    new Menu({
        button: page.querySelector<HTMLElement>(".pk-split-button [aria-haspopup]")!,
        items: [
            { label: "Send", icon: "run", hotKey: "Ctrl+Enter" },
            { label: "Send and save the answer", icon: "download" },
            { label: "Send 10 times", icon: "run-all" },
        ],
    });
    const button = (selector: string) => page.querySelector<HTMLElement>(selector)!;
    button("[aria-label=Delete]").onclick = async () => {
        const isSure = await ask({ title: "Delete “Get weather”?", text: "This can't be undone.", action: "Delete", danger: true });
        if (isSure) notify("“Get weather” deleted", { action: { label: "Undo", onClick: () => {} } });
    };
    button(".sb-sample-actions .pk-split-button .pk-button").onclick = () => {
        const answer = new Promise((done) => setTimeout(done, 1500));
        void showProgress(answer, { text: "Sending", over: button(".sb-sample-response") });
    };
    const requests = new List({
        label: button(".sb-sample-list h2"),
        value: "Get weather",
        items: ["Get weather", "List of cities", "Forecast for a week", "Add a station", "Delete a station"].map((label) => ({
            value: label,
            label,
        })),
        menu: (item) =>
            item
                ? [
                      { label: "Open in a new tab", icon: "open-link" },
                      { label: "Rename", icon: "rename", hotKey: "F2" },
                      { label: "Duplicate", icon: "duplicate" },
                      { label: "Copy as", icon: "copy", items: [{ label: "cURL" }, { label: "fetch" }, { label: "Markdown" }] },
                      { label: "Delete", icon: "delete", hotKey: "Del", danger: true, startGroup: true },
                  ]
                : [{ label: "New request", icon: "plus" }],
    });
    button(".sb-sample-list .pk-panel-body").append(requests.mount());
    const listWidth = new Splitter({ label: "Width of the requests", size: 230, min: 140, minOther: 300 });
    button(".sb-sample-list").after(listWidth.mount());
    return page;
}
