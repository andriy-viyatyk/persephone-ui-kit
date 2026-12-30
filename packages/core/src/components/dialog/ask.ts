import type { IconName } from "../../icons/icon.js";
import { texts } from "../../texts.js";
import { Dialog } from "./Dialog.js";

export interface AskOptions {
    /** The question: “Delete 3 stations?” */
    title: string;
    /** What happens then, or what can't be undone. */
    text?: string | undefined;
    /** What the button does: “Delete”. Not “Yes” or “OK”. */
    action: string;
    /** The action deletes something. */
    danger?: boolean | undefined;
    /** Instead of “Cancel”. */
    cancel?: string | undefined;
    icon?: IconName | undefined;
}

export interface AskTextOptions extends Omit<AskOptions, "danger"> {
    label: string;
    value?: string | undefined;
    placeholder?: string | undefined;
    /** Says what is wrong with the value, or nothing when it is right. */
    check?: ((value: string) => string | undefined) | undefined;
}

/** Asks a question. `true`: the user has chosen the action. */
export function ask(options: AskOptions): Promise<boolean> {
    return new Promise((answer) => {
        let isChosen = false;
        new Dialog({
            title: options.title,
            icon: options.icon,
            content: options.text,
            buttons: [
                { label: options.cancel ?? texts.cancel },
                {
                    label: options.action,
                    variant: options.danger ? "danger" : "primary",
                    onClick: () => {
                        isChosen = true;
                    },
                },
            ],
            onClose: () => answer(isChosen),
        }).open();
    });
}

/** Asks for a short text, for example a name. `undefined`: the user has cancelled. */
export function askText(options: AskTextOptions): Promise<string | undefined> {
    const { check } = options;
    const content = document.createElement("div");
    content.className = "pk-dialog-ask";
    const field = document.createElement("label");
    field.className = "pk-field";
    const label = document.createElement("span");
    label.className = "pk-field-label";
    label.textContent = options.label;
    const input = document.createElement("input");
    input.className = "pk-input";
    input.type = "text";
    input.value = options.value ?? "";
    input.placeholder = options.placeholder ?? "";
    const error = document.createElement("span");
    error.className = "pk-field-error";
    error.setAttribute("role", "alert");
    field.append(label, input);
    if (options.text) content.append(options.text);
    content.append(field);

    /** Shown only after the first try: nobody has to be corrected while still typing. */
    function isRight(): boolean {
        const problem = check?.(input.value);
        error.textContent = problem ?? "";
        if (problem) field.append(error);
        else error.remove();
        input.setAttribute("aria-invalid", String(Boolean(problem)));
        return !problem;
    }

    return new Promise((answer) => {
        let value: string | undefined;
        new Dialog({
            title: options.title,
            icon: options.icon,
            content,
            width: 400,
            buttons: [
                { label: options.cancel ?? texts.cancel },
                {
                    label: options.action,
                    variant: "primary",
                    onClick: () => {
                        if (!isRight()) {
                            input.oninput = isRight;
                            input.focus();
                            return false;
                        }
                        value = input.value;
                        return true;
                    },
                },
            ],
            onOpen: () => input.select(),
            onClose: () => answer(value),
        }).open();
    });
}
