import { icon, type IconName } from "@persephone-ui/core";
import { markdownTexts } from "./texts.js";

/** A button on a block, behind "Copy". */
export interface BlockButton {
    icon: IconName | Element;
    /** What it does, as its tooltip: "Open in the editor". */
    label: string;
    /** Written as `data-name`, for CSS and tests. That of "Copy" is `copy`. */
    name?: string | undefined;
    /** `event.currentTarget` is the button, for example to open a menu there. */
    onClick: (event: MouseEvent) => void | Promise<void>;
}

/** How long a button says how it went, in ms. */
const ANSWER = 1200;
const FAILURE = 3000;

/** The buttons of one block, over its upper edge. */
export class BlockButtons {
    readonly root = document.createElement("span");
    private others: BlockButton[] = [];

    constructor(
        private readonly copy: () => void | Promise<void>,
        others: BlockButton[],
    ) {
        this.root.className = "pk-markdown-buttons";
        this.draw(others);
    }

    /** The block has changed. The same buttons stay, because one of them may be pressed at the moment. */
    update(others: BlockButton[]): void {
        if (nameOf(others) === nameOf(this.others)) this.others = others;
        else this.draw(others);
    }

    private draw(others: BlockButton[]): void {
        this.others = others;
        const { copy: label, copied, notCopied, failed } = markdownTexts;
        this.root.replaceChildren(
            makeButton({ icon: "copy", label, name: "copy", onClick: this.copy }, notCopied, copied),
            ...others.map((button, index) => makeButton({ ...button, onClick: (event) => this.others[index]!.onClick(event) }, failed)),
        );
    }
}

/** What one sees of them. An icon that is an element may be a new one each time, so it doesn't count. */
const nameOf = (buttons: BlockButton[]) => JSON.stringify(buttons.map(({ icon, label }) => [label, typeof icon === "string" && icon]));

function makeButton({ icon: picture, label, name, onClick }: BlockButton, failure: string, success?: string): HTMLButtonElement {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "pk-icon-button";
    if (name) button.dataset.name = name;
    const show = (content: IconName | Element, text: string) => {
        button.replaceChildren(typeof content === "string" ? icon(content) : content);
        button.title = text;
        button.setAttribute("aria-label", text);
    };
    show(picture, label);

    let timer: number | undefined;
    const answer = (name: IconName, text: string, time: number) => {
        clearTimeout(timer);
        show(name, text);
        timer = window.setTimeout(() => show(picture, label), time);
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
