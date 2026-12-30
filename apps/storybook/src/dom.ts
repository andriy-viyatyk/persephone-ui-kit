/** Makes an element: `el("div", "pk-panel", title, body)`. Instead of the class it takes properties too. */
export function el<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    props: string | Partial<HTMLElementTagNameMap[K]>,
    ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
    const element = document.createElement(tag);
    if (typeof props === "string") element.className = props;
    else Object.assign(element, props);
    element.append(...children);
    return element;
}

/** Copies a text, and shows on the button for a moment that it has. */
export async function copyText(text: string, button: HTMLElement): Promise<void> {
    await navigator.clipboard.writeText(text);
    button.dataset.copied = "";
    setTimeout(() => delete button.dataset.copied, 1200);
}

export function panel(title: string, ...body: (Node | string)[]): HTMLElement {
    return el(
        "section",
        "pk-panel",
        el("header", "pk-panel-header", el("h2", "pk-panel-title", title)),
        el("div", "pk-panel-body", ...body),
    );
}
