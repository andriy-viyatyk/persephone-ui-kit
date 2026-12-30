/** What Tab stops at, in order. */
export function tabStops(root: HTMLElement): HTMLElement[] {
    const all = root.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, summary, iframe, [tabindex]");
    return [...all].filter(
        (element) => element.tabIndex >= 0 && !element.matches(":disabled") && element.checkVisibility({ visibilityProperty: true }),
    );
}

/** Tab stops once at a group of radio buttons. */
export function isSameStop(a: Element | null, b: Element): boolean {
    if (a === b) return true;
    const isGroup = a instanceof HTMLInputElement && b instanceof HTMLInputElement && a.type === "radio" && b.type === "radio";
    return isGroup && a.name !== "" && a.name === b.name;
}
