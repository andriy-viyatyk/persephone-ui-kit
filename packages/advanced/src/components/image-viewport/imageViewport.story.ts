import type { Story } from "@persephone-ui/core/stories";

export const imageViewport: Story = {
    id: "image-viewport",
    name: "Image viewport",
    summary: "Shows a picture or a drawing that the user can zoom and move: a photo, a map, a diagram.",
    rules: [
        "For a picture in which there is something to look at closely. One that only belongs to a text is an <img>.",
        "It fills its container, so the container needs a height. In a panel, put it into a body with data-flush, or right below the header.",
        "Where the page around it can be scrolled, set wheel: “ctrl”. Otherwise the page stops as soon as the mouse is over the picture.",
        "Always give alt: what is seen in the picture.",
        "What belongs to places in the picture, such as pins or notes, goes into the overlay. What belongs to the viewport, such as a legend, goes into a container around both.",
        "An inline <svg> is shown as a picture too: src: “data:image/svg+xml,” + encodeURIComponent(svg.outerHTML). It needs xmlns.",
        "For a drawing that is made anew while the user types, set keepView, so that they don't lose their place.",
    ],
    exports: ["ImageViewport", "ImageViewportProps"],
    apiTitle: "Options and members",
    api: [
        { name: "src", description: "Address of the picture, also data: or blob:. Another one fits it anew." },
        { name: "alt", description: "What is seen in it, for a screen reader." },
        { name: "keepView", description: "The next src is a new version of the same picture: zoom and place stay. When all of it was in view, all of the new one is. One that can't be shown, such as a drawing whose text is unfinished, doesn't count; without src it begins anew." },
        { name: "enlarge", description: "A picture smaller than the viewport is enlarged until it fits. For drawings; a photo gets blurred." },
        { name: "wheel", description: "“zoom”, or “ctrl”: the wheel zooms only together with Ctrl. Two fingers on a touchpad zoom in both." },
        { name: "controls", description: "The buttons at the bottom right. false when the page has its own." },
        { name: "overlay", description: "An element that lies on the picture, in its pixels: left: 100px is the 100th pixel of the picture. It grows with it; scale: calc(1 / var(--pk-zoom)) keeps something in it as large as it is." },
        { name: "canPan(event)", description: "Return false when a press isn't meant to move the picture, for example event.button !== 0 while the left button draws." },
        { name: "onLoad({ width, height })", description: "The picture is there." },
        { name: "onZoom(zoom)", description: "The zoom has changed, by the user, the page or the size of the window. 1 is the picture's own size." },
        { name: "onCopy()", description: "Ctrl+C, whatever text is selected elsewhere. The page puts the picture into the clipboard." },
        { name: "fit(), zoomIn(), zoomOut(), zoomTo(zoom)", description: "What the buttons do. They wait for the picture when it isn't there yet." },
        { name: "showPoint({ x, y }, zoom)", description: "Brings a place of the picture into the middle, with this zoom or the current one." },
        { name: "pointAt(event)", description: "The place of the picture under the mouse." },
        { name: "toPng(scale)", description: "A Promise of a Blob. Fails when the picture comes from another server that doesn't allow it." },
        { name: "zoom, isFitted, imageSize", description: "How it is shown at the moment." },
        { name: "focus()", description: "Gives it the keyboard, so that its keys work without a click." },
        { name: "update({ … }), dispose()", description: "Changes the options that are given; ends it." },
        { name: "Mouse", description: "The wheel zooms where the mouse is, every button drags the picture, a double click changes between all of it and its own size." },
        { name: "Keys", description: "+ and − zoom, 0 shows all of it, 1 its own size, arrows move it when it is larger than the viewport." },
    ],
    examples: [
        {
            title: "A picture",
            note: "Wheel, drag, double click",
            layout: "page",
            html: `
<section class="pk-panel" style="height: 340px"></section>`,
            script: `
const hills = [0, 1, 2, 3].map((row) => {
    const top = 330 + row * 90;
    const points = Array.from({ length: 13 }, (_, i) => i * 100 + "," + Math.round(top + 60 * Math.sin(i * (0.9 + row * 0.2) + row * 2)));
    return '<polygon points="0,700 ' + points.join(" ") + ' 1200,700" fill="hsl(' + (205 - row * 14) + ' 34% ' + (56 - row * 11) + '%)"/>';
});
const picture =
    '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="700"><rect width="1200" height="700" fill="#e9c9a4"/>' +
    '<circle cx="860" cy="210" r="70" fill="#f7efd9"/>' + hills.join("") + "</svg>";

root.firstElementChild.append(
    new ImageViewport({
        src: "data:image/svg+xml," + encodeURIComponent(picture),
        alt: "Hills in the evening",
    }).mount(),
);`,
        },
        {
            title: "Places on a map",
            note: "Ctrl and the wheel zoom. A station in the list brings the map there; a click on the map adds one",
            layout: "page",
            html: `
<div style="display: flex; gap: 6px; height: 340px">
    <section class="pk-panel" style="width: 170px">
        <header class="pk-panel-header"><h3 class="pk-panel-title">Stations</h3></header>
        <div class="pk-panel-body stations" data-flush></div>
    </section>
    <section class="pk-panel map" style="flex: 1"></section>
</div>`,
            script: `
const land = "M90 420C60 300 170 260 220 170S420 60 540 110 700 90 790 190 760 330 830 420 700 560 560 520 380 600 270 560 120 540 90 420Z";
const lines = [1, 0.8, 0.6, 0.4, 0.2].map((part, i) =>
    '<path d="' + land + '" transform="translate(' + 460 * (1 - part) + " " + 330 * (1 - part) + ") scale(" + part + ')" fill="hsl(' +
    (150 - i * 18) + ' 24% ' + (34 + i * 7) + '%)" stroke="#0003" stroke-width="2"/>');
const map = '<svg xmlns="http://www.w3.org/2000/svg" width="920" height="660"><rect width="920" height="660" fill="#2f5d78"/>' + lines.join("") + "</svg>";

const pins = document.createElement("div");
const viewport = new ImageViewport({
    src: "data:image/svg+xml," + encodeURIComponent(map),
    alt: "Map of the island",
    overlay: pins,
    wheel: "ctrl",
});
root.querySelector(".map").append(viewport.mount());

const stations = [];
const list = new List({ items: [], onChange: (id) => viewport.showPoint(stations[id], 2) });
root.querySelector(".stations").append(list.mount());

const add = (name, x, y) => {
    const id = stations.length;
    stations.push({ x, y });
    const pin = document.createElement("button");
    pin.className = "pk-button";
    pin.dataset.size = "small";
    pin.textContent = name;
    // In the pixels of the map, but always equally large.
    pin.style.cssText = "position: absolute; translate: -50% -50%; scale: calc(1 / var(--pk-zoom)); background: var(--pk-surface); left: " + x + "px; top: " + y + "px";
    pin.onclick = (event) => {
        event.stopPropagation();
        list.update({ value: String(id) });
    };
    pins.append(pin);
    list.update({ items: stations.map((_, i) => ({ value: String(i), label: pins.children[i].textContent })) });
};
add("Harbour", 230, 505);
add("Summit", 470, 325);
add("Lighthouse", 745, 215);
pins.onclick = (event) => {
    const { x, y } = viewport.pointAt(event);
    add("Station " + (stations.length + 1), x, y);
};`,
        },
        {
            title: "A diagram that changes, with the page's own buttons",
            note: "Ctrl and the wheel zoom. Zoom in, then add a step: the place stays",
            layout: "page",
            html: `
<section class="pk-panel" style="height: 300px">
    <div class="pk-toolbar">
        <button class="pk-button add"><svg data-icon="plus"></svg>Step</button>
        <button class="pk-button copy"><svg data-icon="copy"></svg>Copy</button>
        <span class="pk-push pk-toolbar-text zoom"></span>
        <button class="pk-button fit">Fit</button>
    </div>
</section>`,
            script: `
fillIcons(root);
let steps = ["Measure", "Check", "Send"];
const draw = () =>
    "data:image/svg+xml," + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="' + (steps.length * 150 - 30) + '" height="80" font-family="Consolas, monospace" font-size="14">' +
        steps.map((step, i) =>
            '<g transform="translate(' + i * 150 + ' 20)">' + (i ? '<path d="M-28 20H-4M-10 14l6 6-6 6" fill="none" stroke="#8a9aa8" stroke-width="1.5"/>' : "") +
            '<rect x="1" y="1" width="118" height="38" rx="7" fill="#1e8449"/><text x="60" y="25" fill="#fff" text-anchor="middle">' + step + "</text></g>").join("") + "</svg>");

const zoom = root.querySelector(".zoom");
const viewport = new ImageViewport({
    src: draw(),
    alt: "The steps of a measurement",
    keepView: true,
    enlarge: true,
    wheel: "ctrl",
    controls: false,
    onZoom: (value) => (zoom.textContent = Math.round(value * 100) + "%"),
    onCopy: () => copy(),
});
root.querySelector(".pk-panel").append(viewport.mount());

const copy = async () => {
    try {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": viewport.toPng(2) })]);
        notify("The diagram is copied", { tone: "success" });
    } catch (error) {
        notify("It couldn't be copied: " + error.message, { tone: "danger" });
    }
};
root.querySelector(".copy").onclick = copy;
root.querySelector(".fit").onclick = () => viewport.fit();
root.querySelector(".add").onclick = () => {
    steps = [...steps, "Step " + (steps.length + 1)];
    viewport.update({ src: draw() });
};`,
        },
        {
            title: "States",
            layout: "page",
            html: `
<div style="display: flex; gap: 6px; height: 130px">
    <section class="pk-panel" style="flex: 1"></section>
    <section class="pk-panel" style="flex: 1"></section>
</div>`,
            script: `
const [failed, small] = root.firstElementChild.children;
failed.append(new ImageViewport({ src: "data:image/png,broken", alt: "Broken" }).mount());
small.append(
    new ImageViewport({
        src: "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><circle cx="12" cy="12" r="10" fill="#e0a030"/></svg>'),
        alt: "Smaller than the viewport",
        wheel: "ctrl",
    }).mount(),
);`,
        },
    ],
};
