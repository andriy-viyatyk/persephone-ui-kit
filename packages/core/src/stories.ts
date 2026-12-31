import { breadcrumb } from "./components/breadcrumb/breadcrumb.story.js";
import { calendar } from "./components/calendar/calendar.story.js";
import { dualCalendar } from "./components/calendar/dualCalendar.story.js";
import { categoryList } from "./components/category-list/categoryList.story.js";
import { colorDots } from "./components/color-dots/colorDots.story.js";
import { button } from "./components/button/button.story.js";
import { iconButton } from "./components/button/iconButton.story.js";
import { dateInput } from "./components/date-input/dateInput.story.js";
import { dateRangeInput } from "./components/date-input/dateRangeInput.story.js";
import { dialog } from "./components/dialog/dialog.story.js";
import { notification } from "./components/notification/notification.story.js";
import { progressOverlay } from "./components/progress-overlay/progressOverlay.story.js";
import { checkbox } from "./components/choice/checkbox.story.js";
import { radio } from "./components/choice/radio.story.js";
import { switchStory } from "./components/choice/switch.story.js";
import { findBar } from "./components/find-bar/findBar.story.js";
import { flyout } from "./components/flyout/flyout.story.js";
import { imageViewport } from "./components/image-viewport/imageViewport.story.js";
import { input } from "./components/input/input.story.js";
import { list } from "./components/list/list.story.js";
import { multiList } from "./components/list/multiList.story.js";
import { multiSelect } from "./components/select/multiSelect.story.js";
import { select } from "./components/select/select.story.js";
import { menu } from "./components/menu/menu.story.js";
import { minimap } from "./components/minimap/minimap.story.js";
import { numberRange } from "./components/number-range/numberRange.story.js";
import { panel } from "./components/panel/panel.story.js";
import { dot } from "./components/dot/dot.story.js";
import { panelStack } from "./components/panel-stack/panelStack.story.js";
import { splitter } from "./components/splitter/splitter.story.js";
import { pathInput } from "./components/path-input/pathInput.story.js";
import { popover } from "./components/popover/popover.story.js";
import { progress } from "./components/progress/progress.story.js";
import { spinner } from "./components/spinner/spinner.story.js";
import { tag } from "./components/tag/tag.story.js";
import { segmentedControl } from "./components/segmented-control/segmentedControl.story.js";
import { slider } from "./components/slider/slider.story.js";
import { splitButton } from "./components/split-button/splitButton.story.js";
import { tabList } from "./components/tab-list/tabList.story.js";
import { tagsInput } from "./components/tags-input/tagsInput.story.js";
import { textarea } from "./components/textarea/textarea.story.js";
import { tooltip } from "./components/tooltip/tooltip.story.js";
import { timeInput } from "./components/time-input/timeInput.story.js";
import { toolbar } from "./components/toolbar/toolbar.story.js";
import { tree } from "./components/tree/tree.story.js";
import type { StoryGroup } from "./story.js";

export type { ApiRow, Example, Story, StoryGroup } from "./story.js";

/** Every component, in the order in which the storybook lists them. */
export const storyGroups: StoryGroup[] = [
    {
        id: "layout",
        name: "Layout",
        summary: "What a page is divided into.",
        stories: [panel, panelStack, splitter, toolbar],
    },
    {
        id: "navigation",
        name: "Navigation",
        summary: "Where the user is, and the way to somewhere else.",
        stories: [tabList, breadcrumb, findBar],
    },
    {
        id: "buttons",
        name: "Buttons",
        summary: "What the user can do.",
        stories: [button, iconButton, splitButton],
    },
    {
        id: "inputs",
        name: "Inputs",
        summary: "What the user types, chooses or switches on.",
        stories: [input, textarea, select, multiSelect, tagsInput, pathInput, dateInput, dateRangeInput, timeInput, calendar, dualCalendar, numberRange, checkbox, radio, switchStory, segmentedControl, slider, colorDots],
    },
    {
        id: "lists",
        name: "Lists",
        summary: "Many items, of which only those in view are drawn.",
        stories: [list, multiList, tree, categoryList],
    },
    {
        id: "media",
        name: "Media",
        summary: "Pictures and drawings, and the overview of a long page.",
        stories: [imageViewport, minimap],
    },
    {
        id: "overlays",
        name: "Overlays",
        summary: "What opens above the page.",
        stories: [menu, popover, tooltip, dialog, flyout],
    },
    {
        id: "status",
        name: "Status",
        summary: "What is going on, what has happened, and what state a thing is in.",
        stories: [notification, progressOverlay, progress, spinner, tag, dot],
    },
];
