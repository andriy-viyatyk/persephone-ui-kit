import type { Story } from "@persephone-ui/core/stories";
import { avGrid } from "./avGrid.story.js";
import { ownParts } from "./ownParts.story.js";

export type { Story };

export const gridStories: Story[] = [avGrid, ownParts];
