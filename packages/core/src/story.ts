/**
 * What the storybook shows of a component, and the source of its page for agents (`npm run docs`). It is written for somebody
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
    /** The exports of the package that belong to it. Its reference shows their types. */
    exports?: string[];
    /** Title of the next list, when it isn't about classes and attributes. */
    apiTitle?: string;
    /** The classes and attributes, or the options, that exist. */
    api: ApiRow[];
    examples: Example[];
}

/** Components that do something similar. */
export interface StoryGroup {
    id: string;
    name: string;
    /** One sentence: what they have in common. */
    summary: string;
    stories: Story[];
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
    /** Runs after the HTML, and is shown as code below it. `root` is the element around the example; the kit's exports are there by name. */
    script?: string;
    /** Makes the example react, where the code to do it doesn't matter to the reader. */
    run?: (root: HTMLElement) => void;
}
