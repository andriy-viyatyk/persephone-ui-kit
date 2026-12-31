import type { Story } from "@persephone-ui/core/stories";
import { calendar } from "./components/calendar/calendar.story.js";
import { dualCalendar } from "./components/calendar/dualCalendar.story.js";
import { dateInput } from "./components/date-input/dateInput.story.js";
import { dateRangeInput } from "./components/date-input/dateRangeInput.story.js";
import { timeInput } from "./components/time-input/timeInput.story.js";

/** In the order in which the storybook lists them. */
export const dateStories: Story[] = [dateInput, dateRangeInput, timeInput, calendar, dualCalendar];
