import { layerHost, NO_LAYER } from "../../floating/layers.js";
import { icon } from "../../icons/icon.js";
import { texts } from "../../texts.js";

/** With these one types a text. The others, such as a date, have something of the browser at their end. */
const TYPES = ["text", "search", "url", "tel", "email", "password", "number"];

/** Comes before the input is emptied. A component with a value of its own prevents it, and clears that. */
export const CLEAR_EVENT = "pk-clear";

/**
 * Gives every input on the page, now and later, an x that empties it. It is there while the mouse is on an input with a
 * text. A second call changes nothing. The returned function ends it.
 */
export function startClearButtons(): () => void {
    running ??= new ClearButtons();
    return () => {
        running?.stop();
        running = undefined;
    };
}

let running: ClearButtons | undefined;

/**
 * One button for the whole page. An `<input>` can't have anything in it, so the button lies above it: the CSS holds it at
 * the input with `data-clear`, also while the page scrolls.
 */
class ClearButtons {
    private readonly stopped = new AbortController();
    private readonly button = document.createElement("button");
    /** What the mouse is on. */
    private hovered: HTMLInputElement | undefined;
    /** The input that has the button now. */
    private shownAt: HTMLInputElement | undefined;

    constructor() {
        const { button } = this;
        button.type = "button";
        button.className = "pk-icon-button pk-clear";
        button.popover = "manual";
        button.tabIndex = -1; // with the keyboard one selects the text and deletes it
        button.setAttribute(NO_LAYER, ""); // a press on it doesn't close the popover that the input is in
        button.append(icon("close"));
        // Not in the CSS: a newer Chromium warns in the console when it reads the older name there, also behind @supports.
        if (!CSS.supports("position-visibility", "anchor-visible")) button.style.setProperty("position-visibility", "anchors-visible");
        button.addEventListener("mousedown", (event) => event.preventDefault()); // the focus stays in the input
        button.addEventListener("click", () => this.clear());

        const options = { signal: this.stopped.signal, capture: true, passive: true };
        document.addEventListener("pointermove", (event) => this.onMove(event), options);
        document.addEventListener("input", () => this.show(), options);
        document.documentElement.addEventListener("pointerleave", () => this.leave(), { signal: this.stopped.signal });
    }

    stop(): void {
        this.stopped.abort();
        this.leave();
    }

    private onMove(event: PointerEvent): void {
        const { target } = event;
        if (event.pointerType === "touch" || !(target instanceof Element) || this.button.contains(target)) return;
        const box = target.closest(".pk-input:not(.pk-select)");
        const input = box instanceof HTMLInputElement ? box : box?.querySelector<HTMLInputElement>(":scope > input");
        this.hovered = input ?? undefined;
        this.show();
    }

    private leave(): void {
        this.hovered = undefined;
        this.show();
    }

    private show(): void {
        const input = this.hovered && canBeCleared(this.hovered) ? this.hovered : undefined;
        if (input === this.shownAt) return;
        this.shownAt?.removeAttribute("data-clear");
        this.button.remove();
        this.shownAt = input;
        if (!input) return;
        input.setAttribute("data-clear", "");
        this.button.setAttribute("aria-label", texts.clear);
        layerHost(input).append(this.button);
        this.button.showPopover();
    }

    private clear(): void {
        const input = this.shownAt;
        if (!input) return;
        input.focus({ preventScroll: true });
        if (!input.dispatchEvent(new Event(CLEAR_EVENT, { cancelable: true }))) return this.show();
        input.select();
        // As if the user had deleted it: the page gets its events, and Ctrl+Z brings the text back.
        document.execCommand("delete");
        if (input.value !== "") {
            input.value = "";
            input.dispatchEvent(new Event("input", { bubbles: true }));
        }
        this.show();
    }
}

function canBeCleared(input: HTMLInputElement): boolean {
    // data-empty: what stands in it is only the form of a date.
    if (input.value === "" || input.hasAttribute("data-empty") || input.readOnly || input.matches(":disabled")) return false;
    return TYPES.includes(input.type) && input.dataset.clearable !== "false" && input.isConnected;
}
