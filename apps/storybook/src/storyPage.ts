import * as kit from "@persephone-ui/core";
import type { Example, Story } from "@persephone-ui/core/stories";
import { copyText, el, panel } from "./dom.js";

/** `scope`: what the scripts of the examples find by name, usually the exports of the package. */
export function storyPage(story: Story, scope: object = kit): HTMLElement {
    return el(
        "div",
        "sb-page",
        el("div", "sb-intro", el("h1", "", story.name), el("p", "", story.summary)),
        ...story.examples.map((example) => examplePanel(example, scope)),
        panel("Rules", el("ul", "sb-rules", ...story.rules.map((rule) => el("li", "", rule)))),
        panel(
            story.apiTitle ?? "Classes and attributes",
            el("dl", "sb-api", ...story.api.flatMap((row) => [el("dt", "", row.name), el("dd", "", row.description)])),
        ),
    );
}

function examplePanel(example: Example, scope: object): HTMLElement {
    const html = example.html.trim();
    const script = example.script?.trim() ?? "";
    const source = [html, script].filter(Boolean).join("\n\n");

    const stage = el("div", `sb-stage sb-stage-${example.layout ?? "column"}`);
    stage.innerHTML = html;
    example.run?.(stage);
    // What is shown is what runs, so an example can't be out of date.
    new Function("root", ...Object.keys(scope), script)(stage, ...Object.values(scope));

    const code = el("pre", { className: "sb-code", hidden: true }, source);
    const showCode = el("button", { className: "pk-button pk-push", type: "button" }, "Code");
    showCode.dataset.size = "small";
    showCode.dataset.variant = "quiet";
    showCode.setAttribute("aria-pressed", "false");
    showCode.onclick = () => {
        code.hidden = !code.hidden;
        showCode.setAttribute("aria-pressed", String(!code.hidden));
    };
    const copy = el("button", { className: "pk-icon-button", type: "button", title: "Copy the code" }, kit.icon("copy"));
    copy.dataset.size = "small";
    copy.setAttribute("aria-label", "Copy the code");
    copy.onclick = () => copyText(source, copy);

    const header = el("header", "pk-panel-header", el("h2", "pk-panel-title", example.title));
    if (example.note) header.append(el("span", "sb-note", example.note));
    header.append(showCode, copy);
    return el("section", "pk-panel", header, stage, code);
}
