import { readdirSync, readFileSync } from "node:fs";
import { iconNames } from "@persephone-ui/core";
import { storyGroups } from "@persephone-ui/core/stories";
import { markdown } from "@persephone-ui/markdown-viewer/stories";
import { describe, expect, test } from "vitest";
import { COMMON, componentPage, isDescribed } from "./componentPage.js";
import { componentList, fillSection, gridApiPage, gridTypesPage, iconsPage, themePage, viewerApiPage } from "./generated.js";
import { Types, type Member } from "./types.js";

// `npm run docs` writes what is generated here; `npm test` says when it is out of date.
const CORE = "packages/core/docs";
const GRID = "packages/av-grid/docs";
const VIEWER = "packages/markdown-viewer/docs";
const types = new Types("packages/core/src/index.ts", "tsconfig.json");
const gridTypes = new Types("packages/av-grid/src/index.ts", "tsconfig.tests.json");
const viewerTypes = new Types("packages/markdown-viewer/src/index.ts", "tsconfig.json");
const stories = storyGroups.flatMap((group) => group.stories);
/** Where a type is described: the component that has its name, or the first that uses it. */
const homes = new Map(
    types.names.flatMap((name) => {
        const users = stories.filter((story) => story.exports?.includes(name));
        const home = users.find((story) => name.startsWith(story.exports![0]!)) ?? users[0];
        return home ? [[name, home] as const] : [];
    }),
);

const read = (path: string) => readFileSync(path, "utf8").replaceAll("\r\n", "\n");
const isWritten = (path: string, text: string) => expect(text).toMatchFileSnapshot(`../../${path}`);

describe("the pages of the components", () => {
    test.for(stories)("$id", (story) => isWritten(`${CORE}/components/${story.id}.md`, componentPage(story, types, homes)));

    test("there are no others", () => {
        expect(readdirSync(`${CORE}/components`).sort()).toEqual(stories.map(({ id }) => `${id}.md`).sort());
    });

    test.for(stories)("$id says something about all of its options", (story) => {
        const own = (story.exports ?? []).filter((name) => /^(interface|class) /.test(types.print(name)));
        const isSilent = ({ name, comment }: Member) => !comment && !COMMON.includes(name) && !isDescribed(story, name);
        expect(own.flatMap((name) => types.membersOf(name).filter(isSilent).map((member) => `${name}.${member.name}`))).toEqual([]);
    });
});

describe("the other pages that are generated", () => {
    test("the index", () => isWritten(`${CORE}/index.md`, fillSection(read(`${CORE}/index.md`), "components", componentList(storyGroups))));
    test("the theme", () => isWritten(`${CORE}/theme.md`, themePage(read("packages/core/src/theme/theme.css"))));
    test("the icons", () => isWritten(`${CORE}/icons.md`, iconsPage(iconNames)));
    test("the grid", () => isWritten(`${GRID}/api.md`, gridApiPage(gridTypes)));
    test("the types of the grid", () => isWritten(`${GRID}/api-types.md`, gridTypesPage(gridTypes)));
    test("the Markdown viewer", () => isWritten(`${VIEWER}/api.md`, viewerApiPage(viewerTypes, markdown)));
});
