import { describe, expect, it } from "vitest";
import { InputError } from "#/errors/input-error.ts";
import { TokenStream } from "#/parsing/token-stream.ts";
import { Scanner } from "#/scanning/scanner.ts";
import type { TokenKind } from "#/scanning/token.ts";
import { Source } from "#/source/source.ts";

/** Returns a token stream at the start of `text`. */
function tokensOf(text: string): TokenStream {
    return new TokenStream(new Scanner(new Source(text)));
}

/** Calls `action` and returns the message and column of the error it throws. */
function inputErrorOf(action: () => unknown): {
    message: string;
    column: number;
} {
    try {
        action();
    } catch (error) {
        if (error instanceof InputError) {
            return { message: error.message, column: error.position.column };
        }
        throw error;
    }
    throw new Error("The action did not throw");
}

describe("TokenStream", () => {
    it("peeks at the next token without consuming it", () => {
        const tokens = tokensOf("1 +");
        const number = {
            kind: "number",
            text: "1",
            value: 1,
            position: { column: 1 },
        };
        expect(tokens.peek()).toEqual(number);
        expect(tokens.peek()).toEqual(number);
    });

    it("consumes the tokens in order, then keeps returning the end token", () => {
        const tokens = tokensOf("1 +");
        expect(tokens.next()).toMatchObject({ kind: "number" });
        expect(tokens.next()).toMatchObject({ kind: "plus" });
        const end = { kind: "end", text: "", position: { column: 4 } };
        expect(tokens.next()).toEqual(end);
        expect(tokens.next()).toEqual(end);
        expect(tokens.peek()).toEqual(end);
    });

    it("scans a token only when it is first needed", () => {
        const tokens = tokensOf("1 $");
        expect(tokens.next()).toMatchObject({ kind: "number" });
        expect(() => tokens.peek()).toThrow('unexpected character "$"');
    });

    describe("expect", () => {
        it("consumes and returns a token of the kind", () => {
            const tokens = tokensOf(") 1");
            expect(tokens.expect("close-paren")).toEqual({
                kind: "close-paren",
                text: ")",
                position: { column: 1 },
            });
            expect(tokens.peek()).toMatchObject({ kind: "number" });
        });

        it.each<[string, TokenKind, string, number]>([
            ["2", "close-paren", 'expected ")", but found "2"', 1],
            [
                " ",
                "close-paren",
                'expected ")", but found the end of the input',
                2,
            ],
            ["1", "end", 'expected the end of the input, but found "1"', 1],
        ])(
            "rejects %j when expecting %s: %s at column %i",
            (text, kind, message, column) => {
                const tokens = tokensOf(text);
                expect(inputErrorOf(() => tokens.expect(kind))).toEqual({
                    message,
                    column,
                });
            },
        );
    });

    describe("unexpected", () => {
        it("returns an error at the next token, saying what was expected", () => {
            const error = tokensOf(" *").unexpected("an expression");
            expect(error).toBeInstanceOf(InputError);
            expect(error.message).toBe('expected an expression, but found "*"');
            expect(error.position).toEqual({ column: 2 });
        });
    });
});
