import { describe, expect, it } from "vitest";
import { InputError } from "#/errors/input-error.ts";
import { Scanner } from "#/scanning/scanner.ts";
import type { Token, TokenKind } from "#/scanning/token.ts";
import { NumberScanner } from "#/scanning/token-scanners/number-scanner.ts";
import type { TokenScanner } from "#/scanning/token-scanners/token-scanner.ts";
import { Source } from "#/source/source.ts";
import { inputErrorOf } from "#tests/helpers/input-error.ts";

/** Scans `text`, up to and including the end token. */
function scanAll(text: string): Token[] {
    const scanner = new Scanner(new Source(text));
    const tokens: Token[] = [];
    let token: Token;
    do {
        token = scanner.nextToken();
        tokens.push(token);
    } while (token.kind !== "end");
    return tokens;
}

function kinds(text: string): TokenKind[] {
    return scanAll(text).map((token) => token.kind);
}

describe("Scanner", () => {
    it("scans an expression into tokens, ending with the end token", () => {
        expect(scanAll("1 + 2 * 3")).toEqual([
            { kind: "number", text: "1", value: 1, position: { column: 1 } },
            { kind: "plus", text: "+", position: { column: 3 } },
            { kind: "number", text: "2", value: 2, position: { column: 5 } },
            { kind: "multiply", text: "*", position: { column: 7 } },
            { kind: "number", text: "3", value: 3, position: { column: 9 } },
            { kind: "end", text: "", position: { column: 10 } },
        ]);
    });

    it("scans each symbol", () => {
        expect(scanAll("+-*/**()")).toEqual([
            { kind: "plus", text: "+", position: { column: 1 } },
            { kind: "minus", text: "-", position: { column: 2 } },
            { kind: "multiply", text: "*", position: { column: 3 } },
            { kind: "divide", text: "/", position: { column: 4 } },
            { kind: "power", text: "**", position: { column: 5 } },
            { kind: "open-paren", text: "(", position: { column: 7 } },
            { kind: "close-paren", text: ")", position: { column: 8 } },
            { kind: "end", text: "", position: { column: 9 } },
        ]);
    });

    it("scans ** as one token, taking the longest match", () => {
        expect(kinds("2**3")).toEqual(["number", "power", "number", "end"]);
        expect(kinds("***")).toEqual(["power", "multiply", "end"]);
        expect(kinds("* *")).toEqual(["multiply", "multiply", "end"]);
    });

    it("never includes a sign in a number", () => {
        expect(kinds("-2")).toEqual(["minus", "number", "end"]);
        expect(kinds("+2")).toEqual(["plus", "number", "end"]);
    });

    it("scans a keyword as a token of its kind", () => {
        expect(scanAll("result*2")).toEqual([
            { kind: "result", text: "result", position: { column: 1 } },
            { kind: "multiply", text: "*", position: { column: 7 } },
            { kind: "number", text: "2", value: 2, position: { column: 8 } },
            { kind: "end", text: "", position: { column: 9 } },
        ]);
    });

    it("scans a number, not an identifier, at a digit", () => {
        expect(kinds("2result")).toEqual(["number", "result", "end"]);
    });

    describe("whitespace", () => {
        it("skips spaces and tabs, which still count as columns", () => {
            expect(scanAll(" \t1\t+ 2  ")).toEqual([
                {
                    kind: "number",
                    text: "1",
                    value: 1,
                    position: { column: 3 },
                },
                { kind: "plus", text: "+", position: { column: 5 } },
                {
                    kind: "number",
                    text: "2",
                    value: 2,
                    position: { column: 7 },
                },
                { kind: "end", text: "", position: { column: 10 } },
            ]);
        });

        it("scans an empty line as just the end token", () => {
            expect(scanAll("")).toEqual([
                { kind: "end", text: "", position: { column: 1 } },
            ]);
        });

        it("scans a line of whitespace as just the end token", () => {
            expect(scanAll(" \t ")).toEqual([
                { kind: "end", text: "", position: { column: 4 } },
            ]);
        });
    });

    it("keeps returning the end token", () => {
        const scanner = new Scanner(new Source("1"));
        scanner.nextToken();
        const end = { kind: "end", text: "", position: { column: 2 } };
        expect(scanner.nextToken()).toEqual(end);
        expect(scanner.nextToken()).toEqual(end);
    });

    it("scans lazily, so an error is thrown only when its token is reached", () => {
        const scanner = new Scanner(new Source("1 $"));
        expect(scanner.nextToken()).toMatchObject({
            kind: "number",
            text: "1",
        });
        expect(() => scanner.nextToken()).toThrow(InputError);
    });

    describe("errors", () => {
        it.each([
            ["1 $ 2", 'unexpected character "$"', 3],
            [".5", 'unexpected character "."', 1],
            ["1.2.3", 'unexpected character "."', 4],
            ["1e3", 'unknown identifier "e3"', 2],
            ["0x10", 'unknown identifier "x10"', 2],
            // An identifier is read whole, and must be a keyword.
            ["results", 'unknown identifier "results"', 1],
            ["result2", 'unknown identifier "result2"', 1],
            ["1 + Result", 'unknown identifier "Result"', 5],
            ["2 * _x", 'unknown identifier "_x"', 5],
            // Only ASCII digits are digits: this is an Arabic-Indic digit one.
            ["١", 'unexpected character "١"', 1],
            // A code point outside the BMP is reported whole.
            ["1 🙂", 'unexpected character "🙂"', 3],
            // Invisible code points are shown by their value.
            ["1 + 2", "unexpected character U+00A0", 2],
            ["1​", "unexpected character U+200B", 2],
            ["\n", "unexpected character U+000A", 1],
            // A token scanner's error is at its column in the line.
            ["2 + 5.", 'expected a digit after "."', 6],
        ])("rejects %j: %s at column %i", (text, message, column) => {
            expect(inputErrorOf(() => scanAll(text))).toEqual({
                message,
                column,
            });
        });

        it("rejects a number too large for a 64-bit float, at its first digit", () => {
            expect(
                inputErrorOf(() => scanAll(`2 + ${"9".repeat(400)}`)),
            ).toEqual({
                message: "number is too large",
                column: 5,
            });
        });
    });

    describe("token scanners", () => {
        it("tries its token scanners in order, and the first token wins", () => {
            const everything: TokenScanner = {
                scan: (cursor) => ({
                    kind: "end",
                    text: "",
                    position: cursor.position,
                }),
            };
            const scanner = new Scanner(new Source("1"), [
                everything,
                new NumberScanner(),
            ]);
            expect(scanner.nextToken()).toMatchObject({ kind: "end" });
        });

        it("needs a token scanner for the end of the input", () => {
            const scanner = new Scanner(new Source(""), [new NumberScanner()]);
            expect(() => scanner.nextToken()).toThrow(
                "no token scanner scans the end of the input",
            );
        });
    });
});
