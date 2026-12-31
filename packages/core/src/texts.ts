/**
 * The few texts that components bring themselves, and the words that several packages use. Replace them for another language:
 * `texts.cancel = "Скасувати"`.
 */
export const texts = {
    close: "Close",
    /** The x in an input. */
    clear: "Clear",
    cancel: "Cancel",
    loading: "Loading",
    /** In a list without items. */
    noItems: "No items",
    /** In a list, when a search has no result. */
    nothingFound: "Nothing found",
    /** Instead of the items of a select, when the function that brings them has failed. */
    notLoaded: "Couldn't be loaded",
    /** The button beside it. */
    tryAgain: "Try again",
    /** In the empty search field of a list. */
    search: "Search",
    /** The button for the parts of a breadcrumb that have no room. */
    more: "More",
    /** What a splitter does. For a screen reader. */
    resize: "Resize",
    /** The ends of a range, of days or of numbers, and both. */
    from: "From",
    to: "To",
    range: "Range",
    selectAll: "Select all",
    /** The same while searching: only those that are found. */
    selectFound: "Select all found",
    countOfAll: "{count} of {all}",
    /** Below the notifications, when there are too many to show. */
    moreNotifications: "{count} more",
};

/** All of them, for a page that translates the kit: `const mine: Texts = { … }` doesn't compile while one is missing, also when an update of the kit brings a new one. */
export type Texts = typeof texts;
