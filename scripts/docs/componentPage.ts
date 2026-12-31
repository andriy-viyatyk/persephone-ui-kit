import type { Example, Story } from "@persephone-ui/core/stories";
import type { Types } from "./types.js";

/** They mean the same in every component; the index describes them. */
export const COMMON = ["label", "size", "disabled", "readOnly", "invalid", "focus", "isOpen", "open", "close", "x", "y"];

/** The page on which a type is described. */
export interface Home {
    story: Story;
    /** The folder of its package. */
    folder: string;
}

/** The reference of a component, made from its story and its types. `homes`: the page of every type of all packages, by name. */
export function componentPage(story: Story, folder: string, types: Types, homes: Map<string, Home>): string {
    const linkTo = (home: Home) => (home.folder === folder ? "" : `../../../${home.folder}/docs/components/`) + `${home.story.id}.md`;
    const own = story.exports ?? [];
    const code = [...own.map((name) => types.print(name, (member) => !isDescribed(story, member))), ...types.printMissing(own)];
    const others = [...homes].filter(([name]) => !own.includes(name) && code.some((one) => new RegExp(`\\b${name}\\b`).test(one)));
    return [
        "---",
        `title: ${JSON.stringify(story.name)}`,
        `summary: ${JSON.stringify(story.summary)}`,
        "---",
        "",
        `# ${story.name}`,
        "",
        own.length ? `\`import { ${own.filter((name) => !/^(interface|type) /.test(types.print(name))).join(", ")} } from "@persephone-ui/${folder}";\`` : "No script: classes on native elements.",
        "",
        "## Rules",
        "",
        ...story.rules.map((rule) => `- ${inline(rule)}`),
        "",
        `## ${story.apiTitle ?? "Classes and attributes"}`,
        "",
        ...story.api.map(({ name, description }) => `- \`${name}\`: ${inline(description)}`),
        ...(code.length ? ["", "## Types", "", "```ts", code.join("\n\n"), "```"] : []),
        ...(others.length ? ["", `Elsewhere: ${others.map(([name, home]) => `\`${name}\` in [${home.story.name}](${linkTo(home)})`).join(", ")}.`] : []),
        "",
        "## Examples",
        ...story.examples.flatMap(example),
        "",
    ].join("\n");
}

/** In the list of its options. The others get their comment from the code. */
export function isDescribed({ api }: Story, member: string): boolean {
    const word = new RegExp(`\\b${member}\\b`);
    return api.some(({ name, description }) => word.test(name) || word.test(description));
}

function example({ title, note, html: markup, script }: Example): string[] {
    const part = (language: string, code = "") => (code.trim() ? ["", `\`\`\`${language}`, code.trim(), "```"] : []);
    return ["", `### ${title}`, ...(note ? ["", inline(note)] : []), ...part("html", markup), ...part("js", script)];
}

/** Markdown would take a tag in a sentence for a tag. */
export function inline(sentence: string): string {
    return sentence.replace(/<\/?[a-z][^>]*>/gi, (tag) => `\`${tag}\``);
}
