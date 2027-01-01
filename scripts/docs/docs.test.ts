import { readdirSync, readFileSync } from "node:fs";
import { advancedTexts } from "@persephone-ui/advanced";
import { advancedStories } from "@persephone-ui/advanced/stories";
import { gridTexts } from "@persephone-ui/av-grid";
import { iconNames, texts } from "@persephone-ui/core";
import { storyGroups } from "@persephone-ui/core/stories";
import { dateTexts } from "@persephone-ui/dates";
import { dateStories } from "@persephone-ui/dates/stories";
import { markdownTexts } from "@persephone-ui/markdown-viewer";
import { markdown } from "@persephone-ui/markdown-viewer/stories";
import { describe, expect, test } from "vitest";
import { COMMON, componentPage, isDescribed, type Home } from "./componentPage.js";
import { componentGroups, componentList, fillSection, gridApiPage, gridTypesPage, iconsPage, textsPage, themePage, viewerApiPage } from "./generated.js";
import { Types, type Member } from "./types.js";

// `npm run docs` writes what is generated here; `npm test` says when it is out of date.
const CORE = "packages/core/docs";
const DATES = "packages/dates/docs";
const ADVANCED = "packages/advanced/docs";
const GRID = "packages/av-grid/docs";
const VIEWER = "packages/markdown-viewer/docs";
const coreTypes = new Types("packages/core/src/index.ts", "tsconfig.json");
/** What `grid.model` and `grid.render` are, which aren't for a page, and a type of the package with the dates. */
const notOfTheGrid = ["AVGridModel", "RenderGrid", "OpenDateRange"];
const gridTypes = new Types("packages/av-grid/src/index.ts", "tsconfig.tests.json", [...coreTypes.names, ...notOfTheGrid]);
const viewerTypes = new Types("packages/markdown-viewer/src/index.ts", "tsconfig.json");

/** The packages with a page for each component. */
const packages = [
    { folder: "core", types: coreTypes, stories: storyGroups.flatMap((group) => group.stories) },
    { folder: "dates", types: new Types("packages/dates/src/index.ts", "tsconfig.json", coreTypes.names), stories: dateStories },
    { folder: "advanced", types: new Types("packages/advanced/src/index.ts", "tsconfig.json", coreTypes.names), stories: advancedStories },
];
/** Where a type is described: the component that has its name, or the first that uses it. */
const homes = new Map(
    packages.flatMap(({ folder, types, stories }) =>
        types.names.flatMap((name) => {
            const users = stories.filter((story) => story.exports?.includes(name));
            const story = users.find((one) => name.startsWith(one.exports![0]!)) ?? users[0];
            return story ? [[name, { story, folder }] as [string, Home]] : [];
        }),
    ),
);

const read = (path: string) => readFileSync(path, "utf8").replaceAll("\r\n", "\n");
const isWritten = (path: string, text: string) => expect(text).toMatchFileSnapshot(`../../${path}`);

describe.for(packages)("the pages of the components of $folder", ({ folder, types, stories }) => {
    const pages = `packages/${folder}/docs/components`;
    test.for(stories)("$id", (story) => isWritten(`${pages}/${story.id}.md`, componentPage(story, folder, types, homes)));

    test("there are no others", () => {
        expect(readdirSync(pages).sort()).toEqual(stories.map(({ id }) => `${id}.md`).sort());
    });

    test.for(stories)("$id says something about all of its options", (story) => {
        const own = (story.exports ?? []).filter((name) => /^(interface|class) /.test(types.print(name)));
        const isSilent = ({ name, comment }: Member) => !comment && !COMMON.includes(name) && !isDescribed(story, name);
        expect(own.flatMap((name) => types.membersOf(name).filter(isSilent).map((member) => `${name}.${member.name}`))).toEqual([]);
    });
});

describe("the other pages that are generated", () => {
    test("the index, with the components of all three packages", () => {
        const others = [
            { id: "dates", name: "Dates and times", summary: "The package `@persephone-ui/dates`.", stories: dateStories, path: "../../dates/docs/" },
            { id: "advanced", name: "Advanced", summary: "Made from the basic components: the package `@persephone-ui/advanced`.", stories: advancedStories, path: "../../advanced/docs/" },
        ];
        return isWritten(`${CORE}/index.md`, fillSection(read(`${CORE}/index.md`), "components", componentGroups([...storyGroups, ...others])));
    });
    test("the index of dates", () => isWritten(`${DATES}/index.md`, fillSection(read(`${DATES}/index.md`), "components", componentList(dateStories))));
    test("the index of advanced", () => isWritten(`${ADVANCED}/index.md`, fillSection(read(`${ADVANCED}/index.md`), "components", componentList(advancedStories))));
    test("the theme", () => isWritten(`${CORE}/theme.md`, themePage(read("packages/core/src/theme/theme.css"))));
    test("the icons", () => isWritten(`${CORE}/icons.md`, iconsPage(iconNames)));
    test("the texts", () => {
        const folders = ["core", "dates", "advanced", "av-grid", "markdown-viewer"];
        // A component is a folder; what lies beside them is the grid, the Markdown viewer, or a base of several components.
        const users = folders.flatMap((folder) => {
            const src = `packages/${folder}/src`;
            const files = readdirSync(src, { recursive: true, encoding: "utf8" }).map((file) => file.replaceAll("\\", "/")).filter((file) => /(?<!\.(test|story)|texts)\.ts$/.test(file));
            const nameOf = (file: string) => /^components\/([\w-]+)\//.exec(file)?.[1] ?? folder;
            return [...new Set(files.map(nameOf))].sort().map((name) => ({ name, code: files.filter((file) => nameOf(file) === name).map((file) => read(`${src}/${file}`)).join("\n") }));
        });
        const source = (name: string, folder: string, all: Readonly<Record<string, unknown>>) => ({ name, package: folder, texts: all, source: read(`packages/${folder}/src/texts.ts`), users });
        const sources = [
            source("texts", "core", texts),
            source("dateTexts", "dates", dateTexts),
            source("advancedTexts", "advanced", advancedTexts),
            source("gridTexts", "av-grid", gridTexts),
            source("markdownTexts", "markdown-viewer", markdownTexts),
        ];
        return isWritten(`${CORE}/texts.md`, textsPage(sources));
    });
    test("the grid", () => isWritten(`${GRID}/api.md`, gridApiPage(gridTypes)));
    test("the types of the grid", () => isWritten(`${GRID}/api-types.md`, gridTypesPage(gridTypes)));
    test("the types of the grid name no type that isn't exported", () => expect(gridTypes.printMissing(gridTypes.names)).toEqual([]));
    test("the Markdown viewer", () => isWritten(`${VIEWER}/api.md`, viewerApiPage(viewerTypes, markdown)));
});
