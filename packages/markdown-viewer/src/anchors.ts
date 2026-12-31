const HEADINGS = "h1, h2, h3, h4, h5, h6";

/** The name of a heading in a link, as GitHub makes it: "What’s new?" is `whats-new`. */
export function slugOf(heading: string): string {
    return heading
        .toLowerCase()
        .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\s-]/gu, "")
        .trim()
        .replace(/[\s-]+/g, "-");
}

/** Gives every heading a name that links in the text can use; the second "Rules" is `rules-1`. */
export function nameHeadings(content: DocumentFragment): void {
    const used = new Map<string, number>();
    for (const heading of content.querySelectorAll<HTMLElement>(HEADINGS)) {
        const slug = slugOf(heading.textContent);
        if (heading.dataset.anchor || !slug) continue;
        const count = used.get(slug) ?? 0;
        used.set(slug, count + 1);
        heading.dataset.anchor = count ? `${slug}-${count}` : slug;
    }
}

/** Finds the place also when the link was written for another program: with capital letters, or with the points of the heading. */
export function findAnchor(root: HTMLElement, name: string): HTMLElement | undefined {
    if (!name) return undefined;
    const names = [name, decode(name)];
    const places = [...root.querySelectorAll<HTMLElement>("[data-anchor]")];
    const lower = names.map((one) => one.toLowerCase());
    return (
        places.find((place) => names.includes(place.dataset.anchor!)) ??
        places.find((place) => lower.includes(place.dataset.anchor!.toLowerCase())) ??
        places.find((place) => place.matches(HEADINGS) && slugOf(place.textContent) === slugOf(names[1]!))
    );
}

function decode(name: string): string {
    try {
        return decodeURIComponent(name);
    } catch {
        return name;
    }
}
