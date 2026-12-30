import { hasWords, searchWords } from "../../search.js";
import type { ListItem } from "../list/ListBase.js";

/** One name in a level. Its `value` is the path up to it, without a separator at the end. */
export interface PathItem extends ListItem {
    value: string;
    /** There is more in it. */
    isFolder: boolean;
}

export interface PathRules {
    separator: string;
    /** The last level to choose from. */
    maxDepth: number | undefined;
}

const order = new Intl.Collator(undefined, { numeric: true });

/** "work/stations/no" is the folder "work/stations/" and the name "no" in it. */
export function splitPath(text: string, separator: string): { folder: string; name: string } {
    const end = text.lastIndexOf(separator) + separator.length;
    return text.includes(separator) ? { folder: text.slice(0, end), name: text.slice(end) } : { folder: "", name: text };
}

/** Without spaces around it, and without a separator at the end, unless it is a root: "/" or "C:\". */
export function cleanPath(text: string, separator: string): string {
    let path = text.trim();
    if (/^([a-z]:)?[\\/]+$/i.test(path)) return path;
    while (path.endsWith(separator)) path = path.slice(0, -separator.length).trimEnd();
    return path;
}

/** What is in `folder`, which ends with a separator, or is "" for the first level. Folders come first. */
export function itemsIn(folder: string, paths: string[], { separator, maxDepth }: PathRules): PathItem[] {
    const depth = folder.split(separator).filter(Boolean).length + 1;
    if (maxDepth !== undefined && depth > maxDepth) return [];
    const found = new Map<string, PathItem>();
    for (const path of pathsIn(folder, paths)) {
        // In "/usr/bin" the first name is "/usr".
        let start = folder.length;
        while (path.startsWith(separator, start)) start += separator.length;
        const end = path.indexOf(separator, start);
        const value = end < 0 ? path : path.slice(0, end);
        if (value.length <= start) continue;
        const isFolder = end >= 0 && depth !== maxDepth;
        const known = found.get(value);
        if (known) known.isFolder ||= isFolder; // "work" may be there beside "work/tides"
        else found.set(value, { value, label: value.slice(folder.length), isFolder });
    }
    return [...found.values()].sort((a, b) => Number(b.isFolder) - Number(a.isFolder) || order.compare(a.label, b.label));
}

/** Upper and lower case matter only when the folder is there in both. */
function pathsIn(folder: string, paths: string[]): string[] {
    const exact = paths.filter((path) => path.startsWith(folder));
    if (exact.length > 0) return exact;
    const lower = folder.toLowerCase();
    return paths.filter((path) => path.slice(0, folder.length).toLowerCase() === lower);
}

/** Those with the typed words in their name. Names that begin with the text come first. */
export function findItems(items: PathItem[], name: string): PathItem[] {
    const words = searchWords(name);
    if (words.length === 0) return items;
    const lower = name.trimStart().toLowerCase();
    const begins = (item: PathItem) => Number(item.label.toLowerCase().startsWith(lower));
    return items.filter((item) => hasWords(item.label, words)).sort((a, b) => begins(b) - begins(a));
}
