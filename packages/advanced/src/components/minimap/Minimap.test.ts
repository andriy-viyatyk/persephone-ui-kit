// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { Minimap } from "./Minimap.js";

const minimaps: Minimap[] = [];
function create(html: string) {
    document.body.innerHTML = `<div class="content">${html}</div>`;
    const target = document.body.firstElementChild as HTMLElement;
    const minimap = new Minimap({ target });
    minimaps.push(minimap);
    target.after(minimap.mount());
    const copy = () => minimap.root.querySelector(".pk-minimap-copy > *")!;
    return { target, minimap, copy, same: () => expect(copy().innerHTML).toBe(target.innerHTML) };
}
const changed = () => new Promise((resolve) => setTimeout(resolve));

afterEach(() => {
    for (const minimap of minimaps.splice(0)) minimap.dispose();
    document.body.replaceChildren();
});

describe("Minimap", () => {
    it("copies the element with its classes", () => {
        const { copy, same } = create(`<h1 id="a">Title</h1><p class="b">Text <b>bold</b></p>`);
        expect(copy().className).toBe("content");
        same();
    });

    it("follows texts, attributes and children", async () => {
        const { target, same } = create(`<h1>Title</h1><p class="b">Text <b>bold</b></p><ul><li>1</li><li>2</li></ul>`);
        target.querySelector("h1")!.firstChild!.nodeValue = "Another";
        target.querySelector("p")!.className = "c";
        target.querySelector("b")!.remove();
        const list = target.querySelector("ul")!;
        list.append(list.firstElementChild!);
        target.prepend(list);
        await changed();
        same();
    });

    it("adds what comes in steps only once", async () => {
        const { target, same } = create("");
        const section = document.createElement("section");
        target.append(section);
        const text = document.createElement("p");
        section.append(text);
        text.append("Text");
        await changed();
        same();
    });

    it("copies again what has changed while it was out of the page", async () => {
        const { target, same } = create("<p>1</p><p>2</p>");
        const first = target.firstElementChild!;
        first.remove();
        await changed();
        first.textContent = "3";
        target.append(first);
        await changed();
        same();
    });

    it("leaves the choice to the real radio button, and runs nothing", async () => {
        const { target, copy } = create(
            `<input type="radio" name="x" value="1"><input type="radio" name="x" value="2" checked><img src="a.png" onerror="stop()"><details name="d" open></details><script>stop()</script>`,
        );
        const [, second] = target.querySelectorAll("input");
        expect(second!.checked).toBe(true);
        expect(copy().querySelectorAll("input")[1]!.checked).toBe(true);
        expect(copy().querySelector("[name], [onerror]")).toBeNull();
        expect(copy().querySelector("script")!.textContent).toBe("");
        target.querySelector("img")!.setAttribute("onload", "stop()");
        await changed();
        expect(copy().querySelector("[onload]")).toBeNull();
    });

    it("leaves out the attributes that the page names, but keeps the ids of a drawing", async () => {
        const { target, minimap, copy } = create(
            `<h1 id="a" data-name="title">Title</h1><svg id="s"><linearGradient id="g"></linearGradient><rect fill="url(#g)" data-name="bar"></rect></svg>`,
        );
        target.dataset.name = "report";
        minimap.update({ leaveOut: ["id", "data-name"] });
        const named = () => minimap.root.querySelectorAll("[data-name]").length;
        const ids = () => [...copy().querySelectorAll("[id]")].map((element) => element.id);
        expect([named(), ids()]).toEqual([0, ["s", "g"]]);
        target.querySelector("h1")!.dataset.name = "other";
        target.querySelector("h1")!.id = "b";
        target.insertAdjacentHTML("beforeend", `<p id="p" data-name="new">x</p>`);
        await changed();
        expect(copy().querySelector("p")!.textContent).toBe("x");
        expect([named(), ids()]).toEqual([0, ["s", "g"]]);
        minimap.update({ leaveOut: undefined });
        expect([named(), ids()]).toEqual([4, ["b", "s", "g", "p"]]);
    });

    it("shows what the user has entered", () => {
        const { target, copy } = create(`<input value="old"><textarea></textarea>`);
        for (const field of target.querySelectorAll<HTMLInputElement>("input, textarea")) {
            field.value = "new";
            field.dispatchEvent(new Event("input", { bubbles: true }));
        }
        expect([...copy().querySelectorAll<HTMLInputElement>("input, textarea")].map((field) => field.value)).toEqual(["new", "new"]);
    });

    it("has an empty box for a video", async () => {
        const { target, copy } = create(`<video class="map"></video>`);
        const box = () => copy().firstElementChild!;
        expect([box().tagName, box().className]).toEqual(["DIV", "map"]);
        target.firstElementChild!.className = "large";
        await changed();
        expect([copy().childElementCount, box().className]).toEqual([1, "large"]);
    });

    it("leaves itself out when it shows the whole page", async () => {
        document.body.innerHTML = "<p>1</p>";
        const minimap = new Minimap();
        minimaps.push(minimap);
        document.body.append(minimap.mount());
        document.body.append(document.createElement("hr"));
        await changed();
        expect(minimap.root.querySelector("body")!.innerHTML).toBe("<p>1</p><hr>");
    });

    it("stops with dispose, and follows another element with update", async () => {
        const { target, minimap, copy } = create("<p>1</p>");
        const other = document.createElement("div");
        other.textContent = "other";
        minimap.update({ target: other });
        expect(copy().textContent).toBe("other");
        target.textContent = "2";
        await changed();
        expect(copy().textContent).toBe("other");
        const stopped = vi.spyOn(other, "removeEventListener");
        minimap.dispose();
        expect(stopped).toHaveBeenCalled();
        other.textContent = "3";
        await changed();
        expect(copy().textContent).toBe("other");
    });
});
