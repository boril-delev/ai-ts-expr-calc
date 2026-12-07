import { describe, expect, it } from "vitest";
import { Cursor } from "#/scanning/cursor.ts";
import type { KeywordToken } from "#/scanning/token.ts";
import { IdentifierScanner } from "#/scanning/token-scanners/identifier-scanner.ts";
import { Source } from "#/source/source.ts";
import { inputErrorOf } from "#tests/helpers/input-error.ts";

function scan(
    text: string,
    scanner = new IdentifierScanner(),
): { token: KeywordToken | undefined; index: number } {
    const cursor = new Cursor(new Source(text));
    const token = scanner.scan(cursor);
    return { token, index: cursor.index };
}

describe("IdentifierScanner", () => {
    it("scans a keyword as a token of its kind", () => {
        expect(scan("result")).toEqual({
            token: { kind: "result", text: "result", position: { column: 1 } },
            index: 6,
        });
    });

    it("scans at the cursor, with the cursor's position", () => {
        const cursor = new Cursor(new Source("1 + result"));
        cursor.advance(4);
        expect(new IdentifierScanner().scan(cursor)).toEqual({
            kind: "result",
            text: "result",
            position: { column: 5 },
        });
        expect(cursor.isAtEnd).toBe(true);
    });

    it.each(["result+1", "result ", "result(", "result.", "result🙂"])(
        "ends the identifier in %j at the first code point that can't be in one",
        (text) => {
            expect(scan(text)).toMatchObject({
                token: { kind: "result", text: "result" },
                index: 6,
            });
        },
    );

    it.each(["", "1", "1result", " result", "+", "🙂"])(
        "scans nothing in %j, without moving",
        (text) => {
            expect(scan(text)).toEqual({ token: undefined, index: 0 });
        },
    );

    it.each([
        // The whole identifier, not just its start
        ["results", "results"],
        ["resultx + 1", "resultx"],
        // Digits and underscores are part of it, and an underscore can start it.
        ["result2", "result2"],
        ["result_1 + 1", "result_1"],
        ["_result", "_result"],
        ["_", "_"],
        // Case matters.
        ["Result", "Result"],
        ["RESULT", "RESULT"],
        ["foo", "foo"],
        // A combining mark can't be in an identifier, so it ends it.
        ["résult", "re"],
        // Not the inherited keys of an object
        ["constructor", "constructor"],
        ["toString", "toString"],
    ])(
        "rejects %j, whose identifier %j is not a keyword, at its start",
        (text, identifier) => {
            expect(inputErrorOf(() => scan(text))).toEqual({
                message: `unknown identifier "${identifier}"`,
                column: 1,
            });
        },
    );

    it("rejects an unknown identifier at its column in the line", () => {
        const cursor = new Cursor(new Source("2 * foo"));
        cursor.advance(4);
        expect(
            inputErrorOf(() => new IdentifierScanner().scan(cursor)),
        ).toEqual({ message: 'unknown identifier "foo"', column: 5 });
    });

    it("scans the keywords that it is given, counting code points", () => {
        const scanner = new IdentifierScanner({ ans: "result", 𝐱𝐲: "result" });
        expect(scan("𝐱𝐲+1", scanner)).toEqual({
            token: { kind: "result", text: "𝐱𝐲", position: { column: 1 } },
            index: 2,
        });
        expect(scan("ans", scanner)).toMatchObject({
            token: { kind: "result", text: "ans" },
            index: 3,
        });
        // A code point outside the BMP is reported whole.
        expect(inputErrorOf(() => scan("𝐱", scanner))).toEqual({
            message: 'unknown identifier "𝐱"',
            column: 1,
        });
        expect(inputErrorOf(() => scan("result", scanner))).toEqual({
            message: 'unknown identifier "result"',
            column: 1,
        });
    });

    it("scans keywords with underscores and digits that it is given", () => {
        const scanner = new IdentifierScanner({ _: "result", res_2: "result" });
        expect(scan("_", scanner)).toEqual({
            token: { kind: "result", text: "_", position: { column: 1 } },
            index: 1,
        });
        expect(scan("res_2*3", scanner)).toEqual({
            token: { kind: "result", text: "res_2", position: { column: 1 } },
            index: 5,
        });
    });
});
