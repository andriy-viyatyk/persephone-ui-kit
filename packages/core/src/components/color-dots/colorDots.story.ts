import type { Story } from "../../story.js";

export const colorDots: Story = {
    id: "color-dots",
    name: "Colour dots",
    summary: "One colour out of a few, each a dot. A class on <input type=\"radio\">.",
    rules: [
        "For a colour by which the user tells things apart: a profile, a label, a line in a chart. Six to twelve that differ well.",
        "Every dot has an aria-label and a title with the name of its colour.",
        "All of a group have the same name; that makes them a group, also for the arrow keys.",
        "These colours are the same in every theme, so don't take --pk-danger or another role for them.",
        "Where there is little room, show only the chosen one, on an icon button that opens a popover with the others.",
    ],
    api: [
        { name: "pk-color-dot", description: "On the <input type=\"radio\">." },
        { name: "--pk-tone", description: "Its colour: style=\"--pk-tone: tomato\". A pk-dot has the same, to show the colour later." },
        { name: "pk-color-dots", description: "On the <fieldset> around them. The label is its <legend class=\"pk-field-label\">." },
        { name: "checked, disabled", description: "As in HTML. On the <fieldset>, disabled counts for all." },
    ],
    examples: [
        {
            title: "In a form",
            html: `
<fieldset class="pk-color-dots">
    <legend class="pk-field-label">Colour</legend>
    <input type="radio" class="pk-color-dot" name="color" value="dodgerblue" style="--pk-tone: dodgerblue" aria-label="Blue" title="Blue" checked>
    <input type="radio" class="pk-color-dot" name="color" value="mediumpurple" style="--pk-tone: mediumpurple" aria-label="Purple" title="Purple">
    <input type="radio" class="pk-color-dot" name="color" value="hotpink" style="--pk-tone: hotpink" aria-label="Pink" title="Pink">
    <input type="radio" class="pk-color-dot" name="color" value="tomato" style="--pk-tone: tomato" aria-label="Red" title="Red">
    <input type="radio" class="pk-color-dot" name="color" value="orange" style="--pk-tone: orange" aria-label="Orange" title="Orange">
    <input type="radio" class="pk-color-dot" name="color" value="darkkhaki" style="--pk-tone: darkkhaki" aria-label="Sand" title="Sand">
    <input type="radio" class="pk-color-dot" name="color" value="limegreen" style="--pk-tone: limegreen" aria-label="Green" title="Green">
    <input type="radio" class="pk-color-dot" name="color" value="sienna" style="--pk-tone: sienna" aria-label="Brown" title="Brown">
</fieldset>`,
        },
        {
            title: "From a row",
            note: "The dot in front opens the colours",
            html: `
<div class="row" style="display: flex; align-items: center; gap: 6px">
    <button class="pk-icon-button" aria-label="Change the colour" title="Change the colour"><span class="pk-dot" data-size="large" style="--pk-tone: orange"></span></button>
    <span>Garden</span>
</div>
<template>
    <div class="pk-panel-body">
        <fieldset class="pk-color-dots" aria-label="Colour"></fieldset>
    </div>
</template>`,
            script: `
const button = root.querySelector("button");
const content = root.querySelector("template").content;
const dots = content.querySelector("fieldset");
const colors = { Blue: "dodgerblue", Purple: "mediumpurple", Red: "tomato", Orange: "orange", Green: "limegreen", Brown: "sienna" };

for (const [name, color] of Object.entries(colors)) {
    const dot = document.createElement("input");
    Object.assign(dot, { type: "radio", className: "pk-color-dot", name: "garden", value: color, title: name, checked: color === "orange" });
    dot.setAttribute("aria-label", name);
    dot.style.setProperty("--pk-tone", color);
    dots.append(dot);
}
const popover = new Popover({ button, content, label: "Colour of Garden" });

// The arrow keys send a click too, but they count none: then it stays open, so that one can go on.
dots.addEventListener("click", (event) => {
    if (!event.target.matches("input")) return;
    button.firstElementChild.style.setProperty("--pk-tone", event.target.value);
    if (event.detail > 0) popover.close();
});`,
        },
        {
            title: "Disabled",
            html: `
<fieldset class="pk-color-dots" disabled>
    <legend class="pk-field-label">Colour</legend>
    <input type="radio" class="pk-color-dot" name="color-off" style="--pk-tone: dodgerblue" aria-label="Blue" title="Blue" checked>
    <input type="radio" class="pk-color-dot" name="color-off" style="--pk-tone: tomato" aria-label="Red" title="Red">
    <input type="radio" class="pk-color-dot" name="color-off" style="--pk-tone: limegreen" aria-label="Green" title="Green">
</fieldset>`,
        },
    ],
};
