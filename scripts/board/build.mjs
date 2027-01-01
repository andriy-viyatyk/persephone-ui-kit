// The files that a board copies into its folder: minified, and importing each other with relative paths, so that a page needs neither a build nor an
// import map. `node scripts/board/build.mjs [folder]` writes them, into dist/board when no folder is given.
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { FILES, PACKAGES, packagesJson, problemsIn, versionText } from "./files.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const REPOSITORY = "https://github.com/andriy-viyatyk/persephone-ui-kit";

const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();

function readVersion() {
    const { version } = JSON.parse(readFileSync(join(root, "packages/core/package.json"), "utf8"));
    const [commit, date] = git("log", "-1", "--format=%H %cs").split(" ");
    // Only what the files are made from; a changed page of the docs makes no other file.
    const isChanged = git("status", "--porcelain", "--", ":(glob)packages/*/src/**", "scripts/board", "package-lock.json") !== "";
    return { version, commit, date, isChanged, repository: REPOSITORY };
}

/** The other packages by name become the files beside this one. */
const besideEachOther = {
    name: "beside-each-other",
    enforce: "pre",
    resolveId: (id) => (id.startsWith("@persephone-ui/") ? { id: `./${id.slice("@persephone-ui/".length)}.js`, external: "relative" } : null),
};

async function buildPackage(name, banner, outDir) {
    const at = (path) => join(root, "packages", name, path);
    const hasStyles = FILES[name].includes(`${name}.css`);
    await build({
        configFile: false,
        root: at("."),
        logLevel: "warn",
        plugins: [besideEachOther],
        build: {
            target: "es2023",
            cssTarget: "chrome131", // otherwise the styles are rewritten for browsers that can't show the kit anyway
            outDir,
            emptyOutDir: false, // the others write there too
            copyPublicDir: false,
            modulePreload: false,
            cssCodeSplit: true,
            license: FILES[name].includes(`${name}.licenses.md`) ? { fileName: `${name}.licenses.md` } : false,
            // Not as a library: Vite would leave the spaces in the scripts.
            rolldownOptions: {
                input: { [name]: at("src/index.ts"), ...(hasStyles && { [`${name}-styles`]: at("src/index.css") }) },
                preserveEntrySignatures: "strict",
                output: {
                    entryFileNames: "[name].js",
                    assetFileNames: ({ names }) => (names.some((file) => file.endsWith(".css")) ? `${name}.css` : "[name][extname]"),
                },
            },
        },
    });
    rmSync(join(outDir, `${name}-styles.js`), { force: true }); // an empty script for the stylesheet
    // Written afterwards, because the minifier takes comments away. So a file says what it is, also when it was copied without VERSION.txt.
    for (const file of FILES[name].filter((file) => /\.(js|css)$/.test(file))) {
        const path = join(outDir, file);
        writeFileSync(path, `/*! ${banner} */\n${readFileSync(path, "utf8")}`);
    }
}

const outDir = resolve(process.argv[2] ?? join(root, "dist/board"));
mkdirSync(outDir, { recursive: true });
const known = [...Object.values(FILES).flat(), "VERSION.txt", "LICENSE.txt", "packages.json"];
const others = readdirSync(outDir).filter((file) => !known.includes(file));
if (others.length) throw new Error(`${outDir} has files that aren't from this build: ${others.join(", ")}`);
for (const file of known) rmSync(join(outDir, file), { force: true });

const version = readVersion();
const short = `${version.version}, ${version.commit.slice(0, 7)}${version.isChanged ? " and changes" : ""}, MIT`;
await Promise.all(PACKAGES.map((name) => buildPackage(name, `Persephone UI kit: ${name} ${short}`, outDir)));
writeFileSync(join(outDir, "VERSION.txt"), versionText(version));
writeFileSync(join(outDir, "packages.json"), packagesJson(version));
writeFileSync(join(outDir, "LICENSE.txt"), readFileSync(join(root, "LICENSE"), "utf8"));

const problems = problemsIn(outDir);
if (problems.length) throw new Error(`The files for boards are wrong:\n${problems.join("\n")}`);
const sizes = readdirSync(outDir).map((file) => `  ${file.padEnd(30)}${(readFileSync(join(outDir, file)).length / 1024).toFixed(0).padStart(5)} KB`);
console.log(`${outDir}\n${sizes.join("\n")}`);
