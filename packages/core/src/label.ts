let lastId = 0;

/**
 * Names a component that isn't a native field, by the element with its label, or by a text when no label is shown. A
 * click on the element calls `onClick`. The returned function ends that.
 */
export function showLabel(target: HTMLElement, label: HTMLElement | string | undefined, onClick: () => void): () => void {
    const element = label instanceof HTMLElement ? label : undefined;
    if (element) element.id ||= `pk-label-${++lastId}`;
    setAttribute(target, "aria-labelledby", element?.id);
    setAttribute(target, "aria-label", typeof label === "string" ? label : undefined);
    element?.addEventListener("click", onClick);
    return () => element?.removeEventListener("click", onClick);
}

/** `undefined` takes the attribute away. */
export function setAttribute(element: Element, name: string, value: string | undefined): void {
    if (value === undefined) element.removeAttribute(name);
    else element.setAttribute(name, value);
}
