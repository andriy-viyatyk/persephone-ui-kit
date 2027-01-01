import type { Story, StoryGroup } from "@persephone-ui/core/stories";
import { inline } from "./componentPage.js";
import { firstSentence, type Types } from "./types.js";

/** Puts `content` between the two comments that name a section of a page written by hand. */
export function fillSection(page: string, name: string, content: string): string {
    const [begin, end] = [`<!-- ${name} -->`, `<!-- /${name} -->`];
    const [from, to] = [page.indexOf(begin), page.indexOf(end)];
    if (from < 0 || to < from) throw new Error(`The page has no section ${begin} … ${end}.`);
    return `${page.slice(0, from + begin.length)}\n${content}\n${page.slice(to)}`;
}

/** What there is, and when to take it: for an index. `path` leads from there to the pages. */
export function componentList(stories: Story[], path = ""): string {
    return stories.map((story) => `- [${story.name}](${path}components/${story.id}.md): ${inline(story.summary)}`).join("\n");
}

/** The same in groups. A group with a `path` belongs to another package. */
export function componentGroups(groups: (StoryGroup & { path?: string })[]): string {
    return groups.map(({ name, summary, stories, path }) => `\n**${name}.** ${summary}\n\n${componentList(stories, path)}`).join("\n");
}

/** The variables of theme.css with the comments behind them, in its groups. */
export function themePage(css: string): string {
    const lines = css.slice(css.lastIndexOf(":root {")).split("\n");
    const out: string[] = [];
    for (const [index, line] of lines.entries()) {
        const variable = /^\s*(--pk-[\w-]+): ([^;]*);\s*(?:\/\*\s*(.*?)\s*\*\/)?/.exec(line);
        const isFirst = index === 1 || lines[index - 1] === "";
        const heading = isFirst && /^ {4}\/\* (.*?)\.? \*\/$/.exec(line);
        if (variable) {
            const [, name, value = "", description = ""] = variable;
            const size = /^[\d.]+px$/.test(value) ? ` (${value})` : "";
            out.push(`- \`${name}\`${size}: ${description}`);
        } else if (heading) out.push("", `## ${heading[1]!.split(". ")[0]}`, "");
    }
    return `---
title: "Theme"
summary: "All variables of the kit: surfaces, text, controls, meaning, sizes, corners, distances."
---

# Theme

Colours come from the theme of Persephone and change with it, while the page is open; the kit needs nothing for that. A page that stands alone has Persephone's default theme.

- Use \`--pk-*\` in your CSS, by what it means and not by what it looks like today. \`--p-*\` are the colours of Persephone, from which these are made.
- For another tint mix it: \`color-mix(in srgb, var(--pk-warning) 15%, transparent)\`.
- Variables of your own get a prefix of your own, not \`pk-\`. What begins with \`--_pk-\` belongs to the kit alone: don't set or read it.
- Nothing may depend on whether the theme is dark. Look at your page in a dark and in a light one.
- Text on \`--pk-accent\` is \`--pk-accent-text\`, on \`--pk-selected\` \`--pk-selected-text\`.
${out.join("\n")}

For a canvas read them when you draw: \`getComputedStyle(element).color\` of an element that has the colour, because many are calculated.
`;
}

export function iconsPage(names: readonly string[]): string {
    return `---
title: "Icons"
summary: "The names of all icons, and how to draw one."
---

# Icons

They have the colour of the text around them.

- In HTML: \`<svg data-icon="save"></svg>\`, and after adding it \`fillIcons(element)\`.
- By script: \`button.prepend(icon("save"))\`. \`iconNames\` has all names; one that doesn't exist throws.
- As an option of a component, such as \`icon: "save"\`: the name, or an element of your own.
- An icon of your own: an \`<svg class="pk-icon" viewBox="0 0 24 24">\` with \`currentColor\`. First look whether one of these fits.
- Some show something else than one expects: \`transcript\` is a microphone, \`group\` two squares in a frame and no people, \`open-link\` a bent arrow to the right, \`tools\` a wrench, \`web-scraper\` a
  net of dots. \`arrow-left\` and the others look like \`chevron-…\`; arrows with a shaft are \`filter-arrow-up\` and \`filter-arrow-down\`. There is none for people or a chat.
- An \`<svg>\` of another set has the right size by itself in a button, an input, a tag, a header, and as the \`icon\` of an item. Elsewhere give it the class.

${names.map((name) => `\`${name}\``).join(", ")}
`;
}

/** The texts that a package brings, and where they come from. */
export interface TextSource {
    /** "dateTexts" */
    name: string;
    package: string;
    texts: Readonly<Record<string, unknown>>;
    /** The file with the texts, for the comments in it. */
    source: string;
    /** The components of all packages, each with the script in which the texts are used. */
    users: readonly { name: string; code: string }[];
}

/** Every text of the kit in English, for a page that translates it. */
export function textsPage(sources: readonly TextSource[]): string {
    const english = (text: unknown): string => {
        if (typeof text !== "function") return String(text);
        const names = /^\((.*?)\)/.exec(text.toString())![1]!.split(", ");
        return `(${names.join(", ")}) => ${text(...names.map((name) => `{${name}}`))}`;
    };
    const rows = ({ name, texts, source, users }: TextSource): string[] =>
        Object.entries(texts).flatMap(([key, text]) => {
            // Also `texts[value]`, where the value is one of several names, and `const { copy } = texts`.
            const isUsed = (code: string) => new RegExp(`\\b${name}\\.${key}\\b`).test(code) || (new RegExp(`\\b${name}\\[`).test(code) && code.includes(`"${key}"`)) || new RegExp(`\\{[^}]*\\b${key}\\b[^}]*\\} = ${name};`).test(code);
            const shownBy = users.filter(({ code }) => isUsed(code)).map((user) => user.name);
            const comment = new RegExp(`/\\*\\* (.*?) \\*/\\n {4}${key}:`).exec(source)?.[1] ?? "";
            const row = (own: string, value: unknown) => `| \`${own}\` | ${english(value)} | ${inline([shownBy.join(", "), comment].filter(Boolean).join(". "))} |`;
            return typeof text === "object" ? Object.entries(text!).map(([inner, value]) => row(`${key}.${inner}`, value)) : [row(key, text)];
        });
    return `---
title: "The texts of the kit"
summary: "Every text that a component brings itself, in English, with its name and the component that shows it. For a page in another language."
---

# The texts of the kit

How to replace them: [helpers.md](helpers.md#the-texts-of-the-kit). Leave out those of components that your page doesn't have. Where \`=>\` stands, the text is a function.

${sources.map((source) => `## \`${source.name}\`\n\nOf \`@persephone-ui/${source.package}\`.\n\n| Name | English | Shown by |\n|---|---|---|\n${rows(source).join("\n")}`).join("\n\n")}
`;
}

/** All options, properties and methods of the grid. */
export function gridApiPage(types: Types): string {
    const print = (name: string) => types.print(name, () => true, firstSentence);
    return `---
title: "Options, columns and methods of the grid"
summary: "Every option of AVGrid.create, every property of a column, and every method, with its type. Search in it."
---

# Options, columns and methods

What to do with them is in the pages of the [index](index.md). The types they name are in [api-types.md](api-types.md).

## Options

Of \`AVGrid.create(element, options)\` and \`grid.update(options)\`. \`R\` is the type of a row.

\`\`\`ts
${print("AVGridOptions")}
\`\`\`

## Column

\`\`\`ts
${print("Column")}
\`\`\`

## The grid

\`\`\`ts
${print("AVGrid")}
\`\`\`
`;
}

/** Everything else that the grid exports. */
export function gridTypesPage(types: Types): string {
    const main = ["AVGridOptions", "Column", "AVGrid"];
    const shown = types.names.filter((name) => !main.includes(name));
    const isType = (name: string) => /^(interface|type|class) /.test(types.print(name));
    return `---
title: "Types and functions of the grid"
summary: "The types that options, columns and callbacks of the grid use, and the functions that the package exports. Search in it."
---

# Types and functions

## Types

\`\`\`ts
${shown.filter(isType).map((name) => types.print(name, () => true, firstSentence)).join("\n\n")}
\`\`\`

## Functions and values

\`\`\`ts
${shown.filter((name) => !isType(name)).map((name) => line(types.print(name), firstSentence(types.commentFor(name)))).join("\n")}
\`\`\`

What \`grid.model\` has isn't for a page and may change. The engine is a package of its own: [\`@persephone-ui/render-grid\`](../../render-grid/docs/api.md).
`;
}

/** The options of the Markdown viewer from its story, and all of its types. */
export function viewerApiPage(types: Types, { api }: Story): string {
    const isType = (name: string) => /^(interface|type|class) /.test(types.print(name));
    const print = (name: string) => types.print(name, () => true, firstSentence);
    return `---
title: "Options, members and types of the Markdown viewer"
summary: "Every option and member of MarkdownViewer, and every type and value that the package exports."
---

# Options, members and types

What to do with them is in the pages of the [index](index.md).

${api.map(({ name, description }) => `- \`${name}\`: ${inline(description)}`).join("\n")}

## Types

\`\`\`ts
${types.names.filter(isType).map(print).join("\n\n")}
\`\`\`

## Values

\`\`\`ts
${types.names.filter((name) => !isType(name)).map((name) => line(types.print(name), firstSentence(types.commentFor(name)))).join("\n")}
\`\`\`
`;
}

const line = (code: string, comment: string) => (comment ? `${code} // ${comment}` : code);
