import { describe, expect, it } from "vitest";
import { parseCommand } from "#/repl/parse-command.ts";
import { Source } from "#/source/source.ts";
import { inputErrorOf } from "#tests/helpers/input-error.ts";

describe("parseCommand", () => {
    it.each([":quit", " \t:quit\t "])("parses %j", (line) => {
        expect(parseCommand(new Source(line))).toMatchObject({
            command: "quit",
        });
    });

    it.each(["", " \t ", "1 + 2", "quit", "1 + :quit", " :quit"])(
        "returns undefined for %j, which doesn't start with the prefix",
        (line) => {
            expect(parseCommand(new Source(line))).toBeUndefined();
        },
    );

    it.each([
        [":foo", ":foo", 1],
        [" \t:foo", ":foo", 3],
        [":QUIT", ":QUIT", 1],
        [":quitnow", ":quitnow", 1],
        // It must not find the properties that every object has.
        [":constructor", ":constructor", 1],
        // Only letters are part of the name.
        [":foo1", ":foo", 1],
        [":été", ":été", 1],
        // It has no name.
        [":", ":", 1],
        [": quit", ":", 1],
        ["::quit", ":", 1],
    ])(
        "rejects %j as the unknown command %j, at column %i",
        (line, text, column) => {
            expect(inputErrorOf(() => parseCommand(new Source(line)))).toEqual({
                message: `unknown command "${text}"; type ":help" for a list of commands`,
                column,
            });
        },
    );

    it.each([
        [":quit now", 7],
        [" :quit \t now", 10],
        // Whitespace before the argument is optional.
        [":quit1", 6],
        [":quit:", 6],
        // Like the calculator, it only skips spaces and tabs.
        [":quit ", 6],
    ])(
        "rejects the argument in %j, at column %i, as the command takes none",
        (line, column) => {
            expect(inputErrorOf(() => parseCommand(new Source(line)))).toEqual({
                message: '":quit" takes no argument',
                column,
            });
        },
    );

    it.each([
        [":tree 1 + 2", "1 + 2", 7],
        [" :tree\t 1 + 2 ", "1 + 2 ", 9],
        // Whitespace before the argument is optional.
        [":tree(1)", "(1)", 6],
        [":tree", "", 6],
        // The parser rejects it.
        [":tree\u00a01", "\u00a01", 6],
    ])(
        "parses the argument of %j as %j, at column %i",
        (line, text, column) => {
            const call = parseCommand(new Source(line));
            expect(call?.command).toBe("tree");
            expect(call?.argument.slice(0, call.argument.length)).toBe(text);
            expect(call?.argument.positionAt(0)).toEqual({ column });
        },
    );

    it("gives a command that takes no argument an empty one", () => {
        expect(parseCommand(new Source(" :quit "))?.argument.length).toBe(0);
    });
});
