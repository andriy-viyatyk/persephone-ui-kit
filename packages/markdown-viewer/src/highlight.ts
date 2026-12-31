import type { LanguageFn } from "highlight.js";
import core from "highlight.js/lib/core";
import bash from "highlight.js/lib/languages/bash";
import c from "highlight.js/lib/languages/c";
import cpp from "highlight.js/lib/languages/cpp";
import csharp from "highlight.js/lib/languages/csharp";
import css from "highlight.js/lib/languages/css";
import diff from "highlight.js/lib/languages/diff";
import dockerfile from "highlight.js/lib/languages/dockerfile";
import dos from "highlight.js/lib/languages/dos";
import go from "highlight.js/lib/languages/go";
import graphql from "highlight.js/lib/languages/graphql";
import ini from "highlight.js/lib/languages/ini";
import java from "highlight.js/lib/languages/java";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import kotlin from "highlight.js/lib/languages/kotlin";
import less from "highlight.js/lib/languages/less";
import lua from "highlight.js/lib/languages/lua";
import makefile from "highlight.js/lib/languages/makefile";
import markdown from "highlight.js/lib/languages/markdown";
import objectivec from "highlight.js/lib/languages/objectivec";
import perl from "highlight.js/lib/languages/perl";
import php from "highlight.js/lib/languages/php";
import plaintext from "highlight.js/lib/languages/plaintext";
import powershell from "highlight.js/lib/languages/powershell";
import python from "highlight.js/lib/languages/python";
import pythonRepl from "highlight.js/lib/languages/python-repl";
import r from "highlight.js/lib/languages/r";
import ruby from "highlight.js/lib/languages/ruby";
import rust from "highlight.js/lib/languages/rust";
import scss from "highlight.js/lib/languages/scss";
import shell from "highlight.js/lib/languages/shell";
import sql from "highlight.js/lib/languages/sql";
import swift from "highlight.js/lib/languages/swift";
import typescript from "highlight.js/lib/languages/typescript";
import vbnet from "highlight.js/lib/languages/vbnet";
import wasm from "highlight.js/lib/languages/wasm";
import xml from "highlight.js/lib/languages/xml";
import yaml from "highlight.js/lib/languages/yaml";

/** Draws a code: returns an element or a fragment with it, or `undefined` when it doesn't know the language. */
export type Highlighter = (code: string, language: string) => Node | undefined;

const LANGUAGES: Record<string, LanguageFn> = {
    bash,
    c,
    cpp,
    csharp,
    css,
    diff,
    dockerfile,
    dos,
    go,
    graphql,
    ini,
    java,
    javascript,
    json,
    kotlin,
    less,
    lua,
    makefile,
    markdown,
    objectivec,
    perl,
    php,
    plaintext,
    powershell,
    python,
    "python-repl": pythonRepl,
    r,
    ruby,
    rust,
    scss,
    shell,
    sql,
    swift,
    typescript,
    vbnet,
    wasm,
    xml,
    yaml,
};
const ALIASES: Record<string, string> = { json5: "json", env: "ini", dotenv: "ini", vue: "xml", svelte: "xml", sln: "ini", csproj: "xml" };

/** Above this a code stays plain, so that a very long one doesn't hold up the page. */
const MAX_LENGTH = 200_000;

// One of our own: a page with highlight.js keeps its settings, and the stylesheet of that page doesn't change ours.
const highlighter = core.newInstance();
highlighter.configure({ classPrefix: "pk-code-" });
for (const [name, language] of Object.entries(LANGUAGES)) highlighter.registerLanguage(name, language);
for (const [alias, languageName] of Object.entries(ALIASES)) highlighter.registerAliases(alias, { languageName });

/** Whether the viewer colours a code in this language by itself, by its name or a short one: `typescript`, `ts`. */
export const knowsLanguage = (language: string): boolean => highlighter.getLanguage(language) !== undefined;

export const highlight: Highlighter = (code, language) => {
    if (code.length > MAX_LENGTH || !knowsLanguage(language)) return undefined;
    const template = document.createElement("template");
    // Safe: everything of the code itself is escaped in it.
    template.innerHTML = highlighter.highlight(code, { language, ignoreIllegals: true }).value;
    return template.content;
};
