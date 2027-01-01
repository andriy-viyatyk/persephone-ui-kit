---
title: "The texts of the kit"
summary: "Every text that a component brings itself, in English, with its name and the component that shows it. For a page in another language."
---

# The texts of the kit

How to replace them: [helpers.md](helpers.md#the-texts-of-the-kit). Leave out those of components that your page doesn't have. Where `=>` stands, the text is a function.

## `texts`

Of `@persephone-ui/core`.

| Name | English | Shown by |
|---|---|---|
| `close` | Close | dialog, notification, find-bar, tab-list, av-grid |
| `clear` | Clear | input, number-range, av-grid. The x in an input. |
| `cancel` | Cancel | dialog, progress-overlay |
| `loading` | Loading | list, image-viewport |
| `noItems` | No items | list, tree. In a list without items. |
| `nothingFound` | Nothing found | list, find-bar. In a list, when a search has no result. |
| `notLoaded` | Couldn't be loaded | select, tree. Instead of the items of a select, when the function that brings them has failed. |
| `tryAgain` | Try again | tree. The button beside it. |
| `search` | Search | list, tab-bar, av-grid. In the empty search field of a list. |
| `more` | More | breadcrumb, calendar, tab-bar, tab-list. The button for the parts of a breadcrumb that have no room. |
| `resize` | Resize | splitter, calendar. What a splitter does. For a screen reader. |
| `from` | From | calendar, dates, number-range, av-grid. The ends of a range, of days or of numbers, and both. |
| `to` | To | calendar, dates, number-range, av-grid |
| `range` | Range | calendar, dates, number-range, av-grid |
| `selectAll` | Select all | list, av-grid |
| `selectFound` | Select all found | list. The same while searching: only those that are found. |
| `countOfAll` | {count} of {all} | list |
| `moreNotifications` | {count} more | notification. Below the notifications, when there are too many to show. |

## `dateTexts`

Of `@persephone-ui/dates`.

| Name | English | Shown by |
|---|---|---|
| `previousMonth` | Previous month | calendar |
| `nextMonth` | Next month | calendar |
| `month` | Month | calendar |
| `year` | Year | calendar |
| `chooseDate` | Choose a date | calendar, date-input |
| `chooseTime` | Choose a time | time-input |
| `hour` | Hour | time-input |
| `minute` | Minute | time-input |
| `halfOfDay` | AM or PM | time-input. The switch above the hours. For a screen reader. |
| `noTime` | This isn't a complete time | time-input. Why a typed time is refused. |
| `timeTooEarly` | Not before {time} | time-input |
| `timeTooLate` | Not after {time} | time-input |
| `noDate` | This isn't a complete date | date-input. Why a typed date is refused. |
| `yearFarAway` | Only the years from {from} to {to} | date-input. The year is probably a typing error. |
| `dateTooEarly` | Not before {date} | date-input |
| `dateTooLate` | Not after {date} | date-input |
| `dateDisabled` | This day can't be chosen | date-input |
| `chooseRange` | Choose the first and the last day | calendar, date-input |
| `whichEnds` | First day, last day or both | calendar. What the user chooses, when a range may have only one end: a switch with `texts.from`, `texts.to` and `texts.range`. |
| `fromDate` | From {date} | dates. A range with only one end. |
| `toDate` | To {date} | dates |
| `noRange` | These aren't two complete dates | date-input. Why a typed range is refused. |
| `rangeOrder` | The end is before the beginning | date-input |
| `rangeTooShort` | At least {count} days | date-input |
| `rangeTooLong` | At most {count} days | date-input |
| `rangeDisabled` | Not all of these days can be chosen | date-input |
| `monthsLeftOut` | Months are left out here | calendar. Between two months that don't follow each other. |

## `advancedTexts`

Of `@persephone-ui/advanced`.

| Name | English | Shown by |
|---|---|---|
| `remove` | Remove | tags-input. The x of a tag. |
| `all` | All | category-list. The first item of a category list. |
| `back` | Back | category-list. The arrow of an open category. |
| `newTab` | New tab | tab-bar, tab-list. The button after the tabs. |
| `allTabs` | All tabs | tab-bar. The button of a tab bar without room for all: a menu with them. |
| `whichNumbers` | Lowest number, highest number or both | number-range. What the user enters: a switch with `texts.from`, `texts.to` and `texts.range`. |
| `calculator` | Calculator | number-range. Below the fields for a range of numbers. |
| `deleteLast` | Delete the last character | number-range |
| `workOut` | Work it out | number-range |
| `noNumber` | This isn't a number | number-range. Why a typed number is refused. |
| `numberOrder` | The first number is greater than the second one | number-range |
| `zoomIn` | Zoom in | image-viewport |
| `zoomOut` | Zoom out | image-viewport |
| `fit` | Fit | image-viewport. All of a picture. |
| `actualSize` | Actual size | image-viewport. One pixel of a picture is one of the screen. |
| `noPicture` | The picture can't be shown | image-viewport. Instead of a picture that is broken or not there. |
| `find` | Find | find-bar. In the empty field of a find bar. |
| `previousMatch` | Previous (Shift+Enter) | find-bar |
| `nextMatch` | Next (Enter) | find-bar |
| `foundOf` | {number} of {all} | find-bar. Which place of all that were found one is at. |

## `gridTexts`

Of `@persephone-ui/av-grid`.

| Name | English | Shown by |
|---|---|---|
| `copy` | Copy | av-grid |
| `copyAs` | Copy as | av-grid |
| `copyWithHeaders` | With headers | av-grid |
| `copyAsJson` | JSON | av-grid |
| `copyAsTable` | Formatted table | av-grid |
| `paste` | Paste | av-grid |
| `row` | row | av-grid. What a row is called, unless the grid has the option `rowNoun`. |
| `insertRows` | (count, noun) => Insert {count} {noun}s | av-grid |
| `addRows` | (count, noun) => Add {count} {noun}s | av-grid |
| `deleteRows` | (count, noun) => Delete {count} {noun}s | av-grid |
| `insertColumns` | (count) => Insert {count} columns | av-grid |
| `addColumns` | (count) => Add {count} columns | av-grid |
| `deleteColumns` | (count) => Delete {count} columns | av-grid |
| `insertColumn` | Insert column | av-grid |
| `deleteColumn` | Delete column | av-grid |
| `addRow` | (noun) => Add {noun} | av-grid. The button below the rows. |
| `addColumn` | Add column | av-grid. The button behind the last header. |
| `columns` | Columns | av-grid. The button with the list of columns, and what is in it. |
| `resetColumns` | Reset | av-grid |
| `fixedColumn` | This column is always shown | av-grid |
| `lastColumn` | At least one column is shown | av-grid |
| `onLastRow` | Last row ↓ | av-grid. Where Arrow Down adds a row. |
| `selectRow` | Select row | av-grid. The checkbox of a row, for a screen reader. |
| `filterOps.in` | is any of | av-grid. The conditions of a filter. The popover shows them behind the name of the column: "State is any of". |
| `filterOps.notIn` | is none of | av-grid. The conditions of a filter. The popover shows them behind the name of the column: "State is any of". |
| `filterOps.contains` | contains | av-grid. The conditions of a filter. The popover shows them behind the name of the column: "State is any of". |
| `filterOps.notContains` | doesn't contain | av-grid. The conditions of a filter. The popover shows them behind the name of the column: "State is any of". |
| `filterOps.containsAny` | contains any of | av-grid. The conditions of a filter. The popover shows them behind the name of the column: "State is any of". |
| `filterOps.notContainsAny` | doesn't contain any of | av-grid. The conditions of a filter. The popover shows them behind the name of the column: "State is any of". |
| `filterOps.startsWith` | starts with | av-grid. The conditions of a filter. The popover shows them behind the name of the column: "State is any of". |
| `filterOps.equals` | equals | av-grid. The conditions of a filter. The popover shows them behind the name of the column: "State is any of". |
| `filterOps.range` | is in the range | av-grid. The conditions of a filter. The popover shows them behind the name of the column: "State is any of". |
| `filterOps.notRange` | is outside the range | av-grid. The conditions of a filter. The popover shows them behind the name of the column: "State is any of". |
| `filterOps.blank` | is empty | av-grid. The conditions of a filter. The popover shows them behind the name of the column: "State is any of". |
| `filterOps.notBlank` | is not empty | av-grid. The conditions of a filter. The popover shows them behind the name of the column: "State is any of". |
| `filterNot` | (values) => not {values} | av-grid. A filter "is none of" in the filter bar. |
| `filterQuoted` | (text) => "{text}" | av-grid. A text that is searched, in the filter bar: `contains "harbour"`. And the name of a period behind `filterNot`. |
| `filterFrom` | (value) => from {value} | av-grid. A range in the filter bar that has only one end. With both it is "100 – 250". |
| `filterTo` | (value) => to {value} | av-grid |
| `filterPeriods.last-7-days` | Last 7 days | av-grid. The periods of a filter for dates, below the calendar and in the filter bar. |
| `filterPeriods.last-30-days` | Last 30 days | av-grid. The periods of a filter for dates, below the calendar and in the filter bar. |
| `filterPeriods.this-month` | This month | av-grid. The periods of a filter for dates, below the calendar and in the filter bar. |
| `filterPeriods.last-month` | Last month | av-grid. The periods of a filter for dates, below the calendar and in the filter bar. |
| `filterPeriods.this-year` | This year | av-grid. The periods of a filter for dates, below the calendar and in the filter bar. |
| `filterPeriods.next-30-days` | Next 30 days | av-grid. The periods of a filter for dates, below the calendar and in the filter bar. |
| `filterOrEmpty` | (condition) => {condition}, or empty | av-grid. A filter in the filter bar that also finds rows without a value, or leaves them out. |
| `filterNotEmpty` | (condition) => {condition}, not empty | av-grid |
| `filterCondition` | Condition | av-grid. The button that offers the other conditions. For a screen reader. |
| `filterWithEmpty` | Also rows without a value | av-grid. The checkbox for the same. |
| `filterSearch` | Search or paste values | av-grid. In the empty fields of a filter. |
| `filterText` | Text | av-grid |
| `filterLines` | One text per line | av-grid |
| `filterAddValue` | (text) => Add “{text}” | av-grid. Adds what was typed, when no row has it. |
| `filterMore` | There are more values. Search for them. | av-grid. Below the list, when the page has more values than it has given. |
| `emptyValue` | (empty) | av-grid. A value that is an empty text. |
| `applyFilter` | Apply | av-grid |
| `clearFilter` | Clear | av-grid |
| `clearAllFilters` | Clear all | av-grid |
| `removeFilter` | (column) => Remove the filter of {column} | av-grid. The x of a filter in the filter bar, for a screen reader. |

## `markdownTexts`

Of `@persephone-ui/markdown-viewer`.

| Name | English | Shown by |
|---|---|---|
| `backToText` | Back to the text | markdown-viewer. The arrow behind a footnote. |
| `copy` | Copy | markdown-viewer |
| `copied` | Copied | markdown-viewer |
| `notCopied` | Couldn't be copied | markdown-viewer |
| `failed` | That didn't work | markdown-viewer. A button of the page that has thrown an error. |
