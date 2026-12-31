/** The few texts that the viewer brings itself. Replace them for another language: `markdownTexts.copy = "Копіювати"`. */
export const markdownTexts = {
    /** The arrow behind a footnote. */
    backToText: "Back to the text",
    copy: "Copy",
    copied: "Copied",
    notCopied: "Couldn't be copied",
    /** A button of the page that has thrown an error. */
    failed: "That didn't work",
};

/** All of them, for a page that translates the kit: `const mine: MarkdownTexts = { … }` doesn't compile while one is missing, also when an update of the kit brings a new one. */
export type MarkdownTexts = typeof markdownTexts;
