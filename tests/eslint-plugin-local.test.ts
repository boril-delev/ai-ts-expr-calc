import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ESLint } from "eslint";
import tseslint from "typescript-eslint";
import { beforeAll, describe, expect, it } from "vitest";

const pluginUrl = pathToFileURL(
    path.join(import.meta.dirname, "..", "eslint-plugin-local.ts"),
).href;
const { default: local } = (await import(pluginUrl)) as {
    default: ESLint.Plugin;
};

const FILES: Readonly<Record<string, string>> = {
    "importer.ts": `
import defaultValue, { named, original as renamed, type UsedType } from "./used.ts";
import * as whole from "./whole.ts";
import { fromBarrel } from "./barrel.ts";
const value: UsedType = defaultValue + named + renamed + whole.a + fromBarrel;
async function load(): Promise<unknown> {
    return import("./lazy.ts");
}
void load;
void value;
`,
    "used.ts": `
export default 1;
export const named = 1;
export const original = 1;
export type UsedType = number;
`,
    "whole.ts": `
export const a = 1;
export const b = 1;
`,
    "lazy.ts": `
export const lazy = 1;
`,
    "barrel.ts": `
export { fromOrigin as fromBarrel, reexportedOnly } from "./origin.ts";
export * from "./star.ts";
export { unusedReexport } from "./origin.ts";
`,
    "origin.ts": `
export const fromOrigin = 1;
export const reexportedOnly = 1;
export const unusedReexport = 1;
export const neverImported = 1;
`,
    "star.ts": `
export const starred = 1;
`,
    "unused.ts": `
export const unusedConst = 1, otherUnusedConst = 2;
export function unusedFunction(): void {}
export interface UnusedInterface {}
const listed = 1;
export { listed };
export const usedLocally = 1;
void usedLocally;
`,
    "script.ts": `
const notAModule = 1;
void notAModule;
`,
};

let reports: Readonly<Record<string, string[]>>;

beforeAll(async () => {
    const dir = await fs.realpath(
        await fs.mkdtemp(path.join(os.tmpdir(), "eslint-plugin-local-")),
    );
    try {
        await fs.writeFile(
            path.join(dir, "package.json"),
            JSON.stringify({ type: "module" }),
        );
        await fs.writeFile(
            path.join(dir, "tsconfig.json"),
            JSON.stringify({
                compilerOptions: {
                    module: "nodenext",
                    allowImportingTsExtensions: true,
                    noEmit: true,
                    strict: true,
                    types: [],
                },
            }),
        );
        for (const [name, text] of Object.entries(FILES)) {
            await fs.writeFile(path.join(dir, name), text);
        }
        const eslint = new ESLint({
            cwd: dir,
            overrideConfigFile: true,
            overrideConfig: {
                files: ["**/*.ts"],
                languageOptions: {
                    parser: tseslint.parser,
                    parserOptions: {
                        projectService: true,
                        tsconfigRootDir: dir,
                    },
                },
                plugins: { local },
                rules: { "local/no-unused-exports": "error" },
            },
        });
        const results = await eslint.lintFiles(["*.ts"]);
        reports = Object.fromEntries(
            results.map((result) => [
                path.basename(result.filePath),
                result.messages.map(
                    (message) =>
                        `${String(message.line)}:${String(message.column)}-${String(message.endColumn)} ${message.message}`,
                ),
            ]),
        );
    } finally {
        await fs.rm(dir, { recursive: true, force: true });
    }
});

describe("no-unused-exports", () => {
    it("accepts exports that are imported by name, renamed, by default or as types", () => {
        expect(reports["used.ts"]).toEqual([]);
        expect(reports["importer.ts"]).toEqual([]);
    });

    it("accepts every export of a module imported as a namespace", () => {
        expect(reports["whole.ts"]).toEqual([]);
    });

    it("accepts every export of a module imported dynamically", () => {
        expect(reports["lazy.ts"]).toEqual([]);
    });

    it("accepts every export of a module that is re-exported with *", () => {
        expect(reports["star.ts"]).toEqual([]);
    });

    it("counts a re-export as an import, and checks the re-export itself", () => {
        expect(reports["barrel.ts"]).toEqual([
            '2:36-50 "reexportedOnly" is exported, but no other module imports it',
            '4:10-24 "unusedReexport" is exported, but no other module imports it',
        ]);
        expect(reports["origin.ts"]).toEqual([
            '5:14-27 "neverImported" is exported, but no other module imports it',
        ]);
    });

    it("rejects each export that no other module imports, at its name", () => {
        expect(reports["unused.ts"]).toEqual([
            '2:14-25 "unusedConst" is exported, but no other module imports it',
            '2:31-47 "otherUnusedConst" is exported, but no other module imports it',
            '3:17-31 "unusedFunction" is exported, but no other module imports it',
            '4:18-33 "UnusedInterface" is exported, but no other module imports it',
            '6:10-16 "listed" is exported, but no other module imports it',
            '7:14-25 "usedLocally" is exported, but no other module imports it',
        ]);
    });

    it("ignores a file that isn't a module", () => {
        expect(reports["script.ts"]).toEqual([]);
    });
});
