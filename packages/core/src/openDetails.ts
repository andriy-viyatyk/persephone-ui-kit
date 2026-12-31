/** Opens every `<details>` around an element, so that it can be seen. One in whose `<summary>` it is stays as it is: that is seen anyway. */
export function openDetails(element: Element): void {
    const summary = element.closest("summary");
    for (let details = element.closest("details"); details; details = details.parentElement?.closest("details") ?? null) {
        if (summary?.parentElement !== details) details.open = true;
    }
}
