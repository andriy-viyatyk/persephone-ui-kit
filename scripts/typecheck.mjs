// Each package uses the types of the ones before it, so those come one after the other; the rest runs at the same time.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const tsc = (project) =>
    new Promise((resolve) => {
        const args = ["node_modules/typescript/bin/tsc", "-p", project];
        spawn(process.execPath, args, { cwd: root, stdio: "inherit" }).on("exit", (code) => resolve(code === 0));
    });

let isGood = true;
for (const names of [["render-grid"], ["core"], ["dates", "advanced", "markdown-viewer"], ["av-grid"]]) {
    const results = await Promise.all(names.map((name) => tsc(`packages/${name}/tsconfig.build.json`)));
    isGood = results.every(Boolean) && isGood;
}
const rest = await Promise.all([tsc("tsconfig.json"), tsc("tsconfig.tests.json"), tsc("tsconfig.loose.json"), tsc("tsconfig.nulls.json")]);
process.exitCode = isGood && rest.every(Boolean) ? 0 : 1;
