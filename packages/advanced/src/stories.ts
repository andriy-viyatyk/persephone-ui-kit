import type { Story } from "@persephone-ui/core/stories";
import { categoryList } from "./components/category-list/categoryList.story.js";
import { findBar } from "./components/find-bar/findBar.story.js";
import { imageViewport } from "./components/image-viewport/imageViewport.story.js";
import { minimap } from "./components/minimap/minimap.story.js";
import { multiTree } from "./components/multi-tree/multiTree.story.js";
import { numberRange } from "./components/number-range/numberRange.story.js";
import { pathInput } from "./components/path-input/pathInput.story.js";
import { suggestions } from "./components/suggestions/suggestions.story.js";
import { tabBar } from "./components/tab-bar/tabBar.story.js";
import { tabList } from "./components/tab-list/tabList.story.js";
import { tagsInput } from "./components/tags-input/tagsInput.story.js";

/** In the order in which the storybook lists them. */
export const advancedStories: Story[] = [tabList, tabBar, findBar, pathInput, tagsInput, suggestions, numberRange, categoryList, multiTree, imageViewport, minimap];
