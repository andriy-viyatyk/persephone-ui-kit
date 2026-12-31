import { keepOnTop } from "../../floating/layers.js";
import { icon, type IconName } from "../../icons/icon.js";
import { setAttribute } from "../../label.js";
import { texts } from "../../texts.js";
import { View } from "../../view.js";

export type Tone = "success" | "warning" | "danger" | "info";

export interface NotificationProps {
    text: string;
    tone?: Tone | undefined;
    /** One thing the user can do about it: Undo, Show details. It closes the notification. */
    action?: { label: string; onClick: () => void; name?: string | undefined } | undefined;
    /** Stays until it is closed. One with the tone danger always does. */
    stays?: boolean | undefined;
    /** However it was closed, also by itself. */
    onClose?: (() => void) | undefined;
}

/** How long one is shown at least, in ms. */
const SHOWN = { success: 2000, info: 5000, warning: 5000, action: 8000 };
/** More time for more text, in ms for each character. */
const READING = 60;
/** But not without end, as for a list of paths: it covers a part of the page. The mouse on it stops the time for who reads all of it. */
const READING_MOST = 10_000;
/** So many are shown at once. Those that stay wait until there is a place; the others go earlier. */
const MOST = 3;

const icons: Record<Tone, IconName> = { success: "success", warning: "warning", danger: "error", info: "info" };

/**
 * Tells the user something without waiting for an answer: `notify("Saved", { tone: "success" })`. Returns the
 * notification, so that it can be changed with `update` or closed.
 */
export function notify(text: string, options: Omit<NotificationProps, "text"> = {}): ShownNotification {
    return new ShownNotification({ ...options, text });
}

export class ShownNotification extends View<NotificationProps> {
    private readonly textElement = document.createElement("span");
    private timer: number | undefined;
    private endsAt = 0;
    private left = 0;

    constructor(props: NotificationProps) {
        super(document.createElement("div"), props);
        this.mount();
        corner().add(this);
    }

    /** @internal */
    get stays(): boolean {
        return this.props.stays ?? this.props.tone === "danger";
    }

    close(): void {
        this.dispose();
    }

    override dispose(): void {
        if (!corner().has(this)) return;
        this.pause();
        corner().remove(this);
        super.dispose();
        this.props.onClose?.();
    }

    /** Stops the time: the user is reading. @internal */
    pause(): void {
        if (this.timer === undefined) return;
        clearTimeout(this.timer);
        this.timer = undefined;
        this.left = Math.max(0, this.endsAt - performance.now());
    }

    /** Goes on, with time to finish reading. @internal */
    resume(): void {
        clearTimeout(this.timer);
        this.timer = undefined;
        if (this.stays || corner().isHovered) return;
        const left = Math.max(this.left, 1000);
        this.endsAt = performance.now() + left;
        this.timer = window.setTimeout(() => this.close(), left);
    }

    /** Also with the same text its time starts again: it has just happened once more. */
    override update(changes: Partial<NotificationProps>): void {
        super.update(changes);
        if (!this.isDisposed) this.restart();
    }

    protected override onMount(): void {
        this.textElement.className = "pk-notification-text";
        this.show();
        this.restart();
    }

    protected override onUpdate(): void {
        this.show();
        corner().arrange();
    }

    private show(): void {
        const { root, textElement } = this;
        const { text, tone, action } = this.props;
        root.className = "pk-notification";
        // An error is read out at once, the others after what is being read.
        root.setAttribute("role", tone === "danger" ? "alert" : "status");
        if (tone) root.dataset.tone = tone;
        else delete root.dataset.tone;
        textElement.textContent = text;

        const elements: Element[] = [textElement];
        if (tone) elements.unshift(icon(icons[tone]));
        if (action) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "pk-button";
            button.dataset.size = "small";
            button.textContent = action.label;
            setAttribute(button, "data-name", action.name);
            button.onclick = () => {
                this.close();
                action.onClick();
            };
            elements.push(button);
        }
        const close = document.createElement("button");
        close.type = "button";
        close.className = "pk-icon-button";
        close.dataset.size = "small";
        close.dataset.name = "notification-close";
        close.title = texts.close;
        close.setAttribute("aria-label", texts.close);
        close.append(icon("close"));
        close.onclick = () => this.close();
        root.replaceChildren(...elements, close);
    }

    private restart(): void {
        const { text, tone, action } = this.props;
        const least = action ? SHOWN.action : SHOWN[tone && tone !== "danger" ? tone : "info"];
        this.left = Math.max(least, Math.min(text.length * READING, READING_MOST));
        this.resume();
    }
}

/** The place at the top right where they stand below each other. */
class Corner {
    private readonly root = document.createElement("div");
    private readonly more = document.createElement("div");
    private readonly items: ShownNotification[] = [];
    private takeAway: (() => void) | undefined;
    /** The user is reading. One that comes now, or changes, waits like the others. */
    isHovered = false;

    constructor() {
        const { root, more } = this;
        root.className = "pk-notifications";
        more.className = "pk-notifications-more";
        more.dataset.name = "notifications-more";
        root.append(more);
        root.addEventListener("pointerenter", () => {
            this.isHovered = true;
            for (const item of this.items) item.pause();
        });
        root.addEventListener("pointerleave", () => {
            this.isHovered = false;
            for (const item of this.items) item.resume();
        });
        // The user goes on typing where they were. The text can still be selected.
        root.addEventListener("mousedown", (event) => {
            if (event.target instanceof Element && event.target.closest("button")) event.preventDefault();
        });
    }

    has(item: ShownNotification): boolean {
        return this.items.includes(item);
    }

    add(item: ShownNotification): void {
        this.items.push(item);
        this.more.before(item.root);
        this.takeAway ??= keepOnTop(this.root);
        this.arrange();
        if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
            item.root.animate({ transform: ["translateX(110%)", "none"] }, { duration: 200, easing: "ease-out" });
        }
    }

    remove(item: ShownNotification): void {
        this.items.splice(this.items.indexOf(item), 1);
        item.root.remove();
        this.arrange();
        if (this.items.length > 0) return;
        this.takeAway?.();
        this.takeAway = undefined;
        this.isHovered = false; // what is removed isn't left by the mouse
    }

    /** At most three: newer ones that stay before older ones, and at least one of those that go by themselves. */
    arrange(): void {
        const staying = this.items.filter((item) => item.stays);
        const passing = this.items.filter((item) => !item.stays);
        const placesLeft = Math.max(1, MOST - staying.length);
        if (passing.length > placesLeft) {
            for (const item of passing.slice(0, -placesLeft)) item.close(); // arranges again
            return;
        }
        const waiting = staying.slice(0, -MOST);
        for (const item of this.items) item.root.hidden = waiting.includes(item);
        this.more.hidden = waiting.length === 0;
        this.more.textContent = texts.moreNotifications.replace("{count}", String(waiting.length));
    }
}

let theCorner: Corner | undefined;

function corner(): Corner {
    theCorner ??= new Corner();
    return theCorner;
}
