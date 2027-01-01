/** The words of a search, in any order. No words find everything. */
export function searchWords(text: string): string[] {
    return text.toLocaleLowerCase().split(/\s+/).filter(Boolean);
}

export function hasWords(text: string, words: string[]): boolean {
    if (words.length === 0) return true;
    const lower = text.toLocaleLowerCase();
    return words.every((word) => lower.includes(word));
}

/** A row has one line, also when the name of something is a text of many, such as a message or a log entry. */
export function inOneLine(text: string): string {
    return /[\r\n]/.test(text) ? text.replace(/\s*[\r\n]\s*/g, " ").trim() : text;
}

/** Writes `text` into the element, with what was found in it as `.pk-match`. */
export function showMatches(element: HTMLElement, text: string, words: string[]): void {
    if (words.length === 0) {
        element.textContent = text;
        return;
    }
    // The longest first: "station" and not only the "st" in it.
    const longestFirst = [...words].sort((a, b) => b.length - a.length).map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const parts = text.split(new RegExp(`(${longestFirst.join("|")})`, "gi"));
    // Around every match there is a part, also an empty one, so the matches are the odd ones.
    element.replaceChildren(
        ...parts.map((part, index) => {
            if (index % 2 === 0) return part;
            const match = document.createElement("span");
            match.className = "pk-match";
            match.textContent = part;
            return match;
        }),
    );
}
