/** The texts of the components in this package, besides those of `texts` in the core. Replace them for another language: `advancedTexts.newTab = "Нова вкладка"`. */
export const advancedTexts = {
    /** The x of a tag. */
    remove: "Remove",
    /** The first item of a category list. */
    all: "All",
    /** The arrow of an open category. */
    back: "Back",
    /** The button after the tabs. */
    newTab: "New tab",
    /** The button of a tab bar without room for all: a menu with them. */
    allTabs: "All tabs",
    /** What the user enters: a switch with `texts.from`, `texts.to` and `texts.range`. */
    whichNumbers: "Lowest number, highest number or both",
    /** Below the fields for a range of numbers. */
    calculator: "Calculator",
    deleteLast: "Delete the last character",
    workOut: "Work it out",
    /** Why a typed number is refused. */
    noNumber: "This isn't a number",
    numberOrder: "The first number is greater than the second one",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    /** All of a picture. */
    fit: "Fit",
    /** One pixel of a picture is one of the screen. */
    actualSize: "Actual size",
    /** Instead of a picture that is broken or not there. */
    noPicture: "The picture can't be shown",
    /** In the empty field of a find bar. */
    find: "Find",
    previousMatch: "Previous (Shift+Enter)",
    nextMatch: "Next (Enter)",
    /** Which place of all that were found one is at. */
    foundOf: "{number} of {all}",
};

/** All of them, for a page that translates the kit: `const mine: AdvancedTexts = { … }` doesn't compile while one is missing, also when an update of the kit brings a new one. */
export type AdvancedTexts = typeof advancedTexts;
