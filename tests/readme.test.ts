import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PROMPT } from "#/config/repl.ts";
import { session } from "#tests/helpers/repl.ts";

const README = readFileSync(new URL("../README.md", import.meta.url), "utf8");

/**
 * The README's example sessions: its `text` code blocks that start with the
 * prompt, without the newline at their end. Each shows a session as a terminal
 * does, with what the user typed after each prompt.
 */
const EXAMPLE_SESSIONS = Array.from(
    README.matchAll(/^```text\n(.*?)\n```$/gms),
    (match) => match[1] ?? "",
).filter((block) => block.startsWith(PROMPT));

/**
 * Splits an example session into what the user typed (the rest of each line
 * that starts with the prompt) and what the REPL wrote. Outside a terminal, the
 * REPL doesn't echo what the user types, so what it writes leaves that out.
 */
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

    it.each(EXAMPLE_SESSIONS)(
        "shows what the REPL prints in example session %$",
        async (example) => {
            const { input, output } = splitSession(example);
            expect(await session(input)).toBe(output);
        },
    );
});
