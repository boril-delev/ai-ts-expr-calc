import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { INITIAL_MESSAGE, PROMPT } from "#/config/repl.ts";
import { session, wholeSession } from "#tests/helpers/repl.ts";

const README = readFileSync(new URL("../README.md", import.meta.url), "utf8");

const EXAMPLE_SESSIONS = Array.from(
    README.matchAll(/^```text\n(.*?)\n```$/gms),
    (match) => match[1] ?? "",
).filter(
    (block) => block.startsWith(INITIAL_MESSAGE) || block.startsWith(PROMPT),
);

function splitSession(example: string): { input: string; output: string } {
    let input = "";
    let output = "";
    for (const line of example.split("\n")) {
        if (line.startsWith(PROMPT)) {
            input += `${line.slice(PROMPT.length)}\n`;
            output += PROMPT;
        } else {
            output += `${line}\n`;
        }
    }
    return { input, output };
}

describe("README.md", () => {
    it("has an example session: a text code block that starts with the prompt", () => {
        expect(EXAMPLE_SESSIONS).not.toHaveLength(0);
    });

    it("has an example session that starts with the initial message", () => {
        expect(
            EXAMPLE_SESSIONS.filter((example) =>
                example.startsWith(INITIAL_MESSAGE),
            ),
        ).not.toHaveLength(0);
    });

    it.each(EXAMPLE_SESSIONS)(
        "shows what the REPL prints in example session %$",
        async (example) => {
            const { input, output } = splitSession(example);
            const run = example.startsWith(PROMPT) ? session : wholeSession;
            expect(await run(input)).toBe(output);
        },
    );
});
