/**
 * What the storybook shows of a component, and later the source of its reference for agents. It is written for somebody
 * who has never seen the component: what it is for, what to write, and what to leave out.
 */
export interface Story {
    /** Also the address of its page: #/button */
    id: string;
    name: string;
    /** One sentence: what it is and when to take it. */
    summary: string;
    /** Rules, one sentence each. */
    rules: string[];
    /** The classes and attributes, or the options, that exist. */
    api: ApiRow[];
    examples: Example[];
}

export interface ApiRow {
    name: string;
    description: string;
}

export interface Example {
    title: string;
    /** Shown as it is, and shown as code. */
    html: string;
    /** Under the title, when the example needs a word. */
    note?: string;
    /** `row` puts the elements beside each other; `page` shows them on the ground of the page instead of on a panel. */
    layout?: "row" | "page";
    /** Makes the example react, where a real page would have a script. */
    run?: (root: HTMLElement) => void;
}
