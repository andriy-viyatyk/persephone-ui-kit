/** A mistake in what the page has given to the grid. Its message says the wrong value and what to write. */
export class AVGridError extends Error {
    override readonly name = "AVGridError";
    /** The option that was refused, when `create()` or `setOptions()` refused one. */
    option?: string;
}

export function fail(message: string): never {
    throw new AVGridError(message);
}

export function describe(value: unknown): string {
    if (value === null) return "null";
    if (value === undefined) return "undefined";
    if (Array.isArray(value)) return `an array of ${value.length}`;
    return `${typeof value === "object" ? "an" : "a"} ${typeof value}`;
}
