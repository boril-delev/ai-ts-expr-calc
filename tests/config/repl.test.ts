import { describe, expect, it } from "vitest";
import {
    COMMAND_PREFIX,
    COMMANDS,
    HELP_HINT,
    INITIAL_MESSAGE,
    isCommandLetter,
} from "#/config/repl.ts";

describe("COMMANDS", () => {
    it.each(Object.keys(COMMANDS))(
        "has the name %j, which is made of command letters",
        (name) => {
            expect(Array.from(name).every(isCommandLetter)).toBe(true);
            expect(name).not.toBe("");
        },
    );
});

describe("a message", () => {
    it.each([INITIAL_MESSAGE, HELP_HINT])(
        "%j mentions only commands that exist",
        (message) => {
            const mentioned = Array.from(
                message.matchAll(/"(.*?)"/g),
                (match) => match[1],
            );
            expect(mentioned).not.toHaveLength(0);
            const texts = Object.keys(COMMANDS).map(
                (name) => `${COMMAND_PREFIX}${name}`,
            );
            expect(texts).toEqual(expect.arrayContaining(mentioned));
        },
    );
});

describe("isCommandLetter", () => {
    it.each(["q", "Q", "é", "я"])("is true for %j", (codePoint) => {
        expect(isCommandLetter(codePoint)).toBe(true);
    });

    it.each([
        ["1", "a digit"],
        [":", "the prefix"],
        ["(", "a symbol"],
        [" ", "a space"],
        [" ", "a no-break space"],
        ["​", "a zero-width space"],
        ["́", "a combining mark"],
        ["🙂", "an emoji"],
    ])("is false for %j (%s)", (codePoint) => {
        expect(isCommandLetter(codePoint)).toBe(false);
    });
});
