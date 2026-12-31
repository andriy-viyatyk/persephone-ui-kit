import type { Story } from "../../story.js";

export const slider: Story = {
    id: "slider",
    name: "Slider",
    summary: "A number that is set by feeling: volume, zoom, opacity. A class on <input type=\"range\">.",
    rules: [
        "Only when the exact number hardly matters and its effect is seen or heard at once. Otherwise take an input.",
        "Listen to the event input, not change: it comes while the user drags.",
        "Show the value beside it, when it tells something: 75%, 8 px.",
        "It has a label, or an aria-label. When the number alone says little, set aria-valuetext too, for example “75%”.",
        "Give it sensible limits and a step that is noticed. The arrow keys go one step.",
        "Vertical only in a popover or beside something high.",
    ],
    api: [
        { name: "pk-slider", description: "On the <input type=\"range\">. As wide as its container." },
        { name: "min, max, step, value, disabled", description: "As in HTML. Setting value in a script moves it, without an event." },
        { name: 'data-size="small"', description: "24 px high, with a smaller thumb, for a dense toolbar." },
        { name: 'data-orientation="vertical"', description: "The least value is at the bottom. 166 px high; style=\"height: …\" changes it." },
        { name: "pk-slider-marks", description: "On a <div> as wide as the slider, or as high as a vertical one: values that stand where the thumb would be. It has data-orientation too." },
        { name: "--pk-at", description: "On every element in it: its place, from 0 to 1." },
    ],
    examples: [
        {
            title: "With its value",
            html: `
<label class="pk-field">
    <span class="pk-field-label">Opacity</span>
    <span style="display: flex; align-items: center; gap: 12px">
        <input type="range" class="pk-slider" min="0" max="100" value="60">
        <output style="width: 4ch; text-align: right">60%</output>
    </span>
</label>`,
            script: `
const slider = root.querySelector("input");
slider.addEventListener("input", () => (root.querySelector("output").textContent = slider.value + "%"));`,
        },
        {
            title: "With marks",
            html: `
<div class="pk-field">
    <span class="pk-field-label" id="days-label">Days of the forecast</span>
    <input type="range" class="pk-slider" min="1" max="14" value="7" aria-labelledby="days-label">
    <div class="pk-slider-marks">
        <span style="--pk-at: 0">1</span>
        <span style="--pk-at: 0.4615">7</span>
        <span style="--pk-at: 1">14</span>
    </div>
</div>`,
        },
        {
            title: "In a toolbar",
            layout: "page",
            html: `
<section class="pk-panel" style="width: 420px">
    <div class="pk-toolbar">
        <button class="pk-icon-button" data-size="small" aria-label="Play" title="Play"><svg data-icon="play"></svg></button>
        <input type="range" class="pk-slider" data-size="small" min="0" max="215" value="80" aria-label="Position">
        <span>1:20</span>
    </div>
</section>`,
        },
        {
            title: "Vertical, with values",
            note: "The mouse wheel works too",
            html: `
<div class="zoom" style="display: flex; gap: 8px; width: max-content">
    <input type="range" class="pk-slider" data-orientation="vertical" min="25" max="200" step="5" value="100" aria-label="Zoom">
    <div class="pk-slider-marks" data-orientation="vertical"></div>
</div>`,
            script: `
const zoom = root.querySelector(".zoom");
const slider = root.querySelector("input");
const set = (value) => {
    slider.value = value;
    slider.setAttribute("aria-valuetext", slider.value + "%");
};
for (const value of [200, 150, 100, 75, 50]) {
    const button = document.createElement("button");
    button.className = "pk-button";
    button.dataset.variant = "quiet";
    button.dataset.size = "small";
    button.textContent = value + "%";
    button.style.setProperty("--pk-at", (value - 25) / (200 - 25));
    button.addEventListener("click", () => set(value));
    root.querySelector(".pk-slider-marks").append(button);
}
slider.addEventListener("input", () => set(slider.value));
zoom.addEventListener("wheel", (event) => {
    event.preventDefault(); // the page doesn't scroll
    set(Number(slider.value) - Math.sign(event.deltaY) * 5);
});`,
        },
        {
            title: "States",
            html: `
<input type="range" class="pk-slider" value="0" aria-label="Nothing">
<input type="range" class="pk-slider" value="100" aria-label="All">
<input type="range" class="pk-slider" value="40" aria-label="Disabled" disabled>`,
        },
    ],
};
