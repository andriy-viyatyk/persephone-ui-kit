/** The texts of the fields and calendars, besides those of `texts` in the core. Replace them for another language: `dateTexts.month = "Місяць"`. */
export const dateTexts = {
    previousMonth: "Previous month",
    nextMonth: "Next month",
    month: "Month",
    year: "Year",
    chooseDate: "Choose a date",
    chooseTime: "Choose a time",
    hour: "Hour",
    minute: "Minute",
    /** The switch above the hours. For a screen reader. */
    halfOfDay: "AM or PM",
    /** Why a typed time is refused. */
    noTime: "This isn't a complete time",
    timeTooEarly: "Not before {time}",
    timeTooLate: "Not after {time}",
    /** Why a typed date is refused. */
    noDate: "This isn't a complete date",
    /** The year is probably a typing error. */
    yearFarAway: "Only the years from {from} to {to}",
    dateTooEarly: "Not before {date}",
    dateTooLate: "Not after {date}",
    dateDisabled: "This day can't be chosen",
    chooseRange: "Choose the first and the last day",
    /** What the user chooses, when a range may have only one end: a switch with `texts.from`, `texts.to` and `texts.range`. */
    whichEnds: "First day, last day or both",
    /** A range with only one end. */
    fromDate: "From {date}",
    toDate: "To {date}",
    /** Why a typed range is refused. */
    noRange: "These aren't two complete dates",
    rangeOrder: "The end is before the beginning",
    rangeTooShort: "At least {count} days",
    rangeTooLong: "At most {count} days",
    rangeDisabled: "Not all of these days can be chosen",
    /** Between two months that don't follow each other. */
    monthsLeftOut: "Months are left out here",
};

/** All of them, for a page that translates the kit: `const mine: DateTexts = { … }` doesn't compile while one is missing, also when an update of the kit brings a new one. */
export type DateTexts = typeof dateTexts;
