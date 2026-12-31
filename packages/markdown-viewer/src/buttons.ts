import { icon, type IconName } from "@persephone-ui/core";
import { markdownTexts } from "./texts.js";

/** A button on a block, behind "Copy". */
export interface BlockButton {
    icon: IconName | Element;
    /** What it does, as its tooltip: "Open in the editor". */
    title: string;
    /** `event.currentTarget` is the button, for example to open a menu there. */
    onClick: (event: MouseEvent) => void | Promise<void>;
}

/** How long a button says how it went, in ms. */
const ANSWER = 1200;
const FAILURE = 3000;

/** The buttons of one block, over its upper edge. */
export function makeButtons(copy: () => void | Promise<void>, others: BlockButton[]): HTMLElement {
    const bar = document.createElement("span");
    bar.className = "pk-markdown-buttons";
    const { copy: title, copied, notCopied, failed } = markdownTexts;
    bar.append(makeButton({ icon: "copy", title, onClick: copy }, notCopied, copied), ...others.map((button) => makeButton(button, failed)));
    return bar;
}

function makeButton({ icon: picture, title, onClick }: BlockButton, failure: string, success?: string): HTMLButtonElement {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "pk-icon-button";
    const show = (content: IconName | Element, text: string) => {
        button.replaceChildren(typeof content === "string" ? icon(content) : content);
        button.title = text;
        button.setAttribute("aria-label", text);
    };
    show(picture, title);

    let timer: number | undefined;
    const answer = (name: IconName, text: string, time: number) => {
        clearTimeout(timer);
        show(name, text);
        timer = window.setTimeout(() => show(picture, title), time);
    };
    button.addEventListener("click", async (event) => {
        try {
            await onClick(event);
            if (success) answer("check", success, ANSWER);
        } catch (error) {
            answer("error", failure, FAILURE);
            reportError(error); // for the page, or the console
        }
    });
    return button;
}
