import { restoreFocus } from "./layers.js";

/** What somebody writes in, or a page of its own that may have such a place. */
const WRITING = [
    "textarea",
    'input:not([type="button"], [type="checkbox"], [type="color"], [type="file"], [type="image"], [type="radio"], [type="range"], [type="reset"], [type="submit"])',
    '[contenteditable]:not([contenteditable="false"])',
    '[role="textbox"]',
    "iframe",
    "webview",
].join();

/** These one only presses, so nobody goes on in them with the keyboard. Those that one writes in are asked for first. */
const PRESSED = "a, button, input, summary, [role=button], [role=checkbox], [role=link], [role=switch]";

/** Only these close or choose something and would go on to do it, held down, in what has the focus next. */
const CLOSING_KEYS = ["Enter", "NumpadEnter", "Escape"];

/** The last press of the mouse, until a key is pressed; and what had the focus before it. */
let press: { target: Node; focusBefore: Element | null } | undefined;
let keyDown: string | undefined;
/** This key has closed something. Until it is released, its repeats do nothing. */
let usedKey: string | undefined;
let isWatching = false;

/** Begins to look what the user presses. From the first component on that needs to know it. */
export function watchInput(): void {
    if (isWatching) return;
    isWatching = true;
    const options = { capture: true };
    window.addEventListener(
        "pointerdown",
        ({ target }) => {
            press = target instanceof Node ? { target, focusBefore: document.activeElement } : undefined;
        },
        options,
    );
    window.addEventListener(
        "keydown",
        (event) => {
            press = undefined;
            if (event.repeat && event.code === usedKey) {
                event.preventDefault();
                event.stopImmediatePropagation();
                return;
            }
            usedKey = undefined;
            keyDown = event.code;
        },
        options,
    );
    const release = (): void => {
        keyDown = usedKey = undefined;
    };
    window.addEventListener("keyup", release, options);
    window.addEventListener("blur", release);
}

/** An editor may have no role: with an `editContext` an element gets the text that is typed, without being editable itself. */
function isWriting(element: Element): boolean {
    return element.matches(WRITING) || ("editContext" in element && Boolean(element.editContext));
}

/** It has the focus for its keys, as a list or a tree does, or is a part of something that does: the right button gives the focus to what scrolls in a grid. */
function usesKeys(element: Element): boolean {
    if (!(element instanceof HTMLElement) || element.matches(PRESSED)) return false;
    return element.tabIndex >= 0 || element.closest('[tabindex="0"]') !== null;
}

/**
 * What gets the focus back from something that opens now. A press on a button has moved the focus there; somebody who was
 * writing goes on writing afterwards. When it was the button of what opens, somebody who was in a list goes on there too.
 * A press into another field, or into a list, is different: that is where the user wants to be now.
 */
export function focusToGiveBack(opener?: Element): Element | null {
    watchInput();
    const { activeElement } = document;
    if (!press?.focusBefore?.isConnected) return activeElement;
    const { target, focusBefore } = press;
    const isOnOpener = opener?.contains(target) ?? false;
    if (activeElement && (isWriting(activeElement) || (!isOnOpener && usesKeys(activeElement)))) return activeElement;
    if (!isWriting(focusBefore) && !(isOnOpener && usesKeys(focusBefore))) return activeElement;
    const isOnPressed = activeElement === document.body ? isOnOpener : activeElement?.contains(target);
    return isOnPressed && !activeElement?.contains(focusBefore) ? focusBefore : activeElement;
}

/** The focus was in `root` until the user pressed what had opened it, to close it. So it is still to be given back, unless they write there now. */
export function hasLostFocusToOpener(root: Element, opener: Element | undefined): boolean {
    const { activeElement } = document;
    if (!press?.focusBefore || !opener?.contains(press.target) || !activeElement || isWriting(activeElement)) return false;
    return root.contains(press.focusBefore) && activeElement.contains(press.target);
}

/** Something was closed by a press, and `next` would have got the focus from it. What the press opens has to know it. */
export function passOnFocus(closed: Element, next: Element | null): void {
    if (press?.focusBefore && closed.contains(press.focusBefore)) press.focusBefore = next;
}

/** Something was closed. The key that did it, still held down, isn't meant for what has the focus now. */
export function endKey(): void {
    if (keyDown && CLOSING_KEYS.includes(keyDown)) usedKey = keyDown;
}

/** Gives the focus to the opener itself, from where Tab goes on. */
export function focusOpener(opener: Element | undefined): void {
    if (opener instanceof HTMLElement && opener.tabIndex >= 0) restoreFocus(opener);
}
