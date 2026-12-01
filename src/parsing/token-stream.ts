import { InputError } from "#/errors/input-error.ts";
import type { Scanner } from "#/scanning/scanner.ts";
import type { Token, TokenKind } from "#/scanning/token.ts";
import { describeToken, describeTokenKind } from "./describe-token.ts";

/**
 * The parser's place in the tokens of the input, with one token of lookahead.
 * It scans a token only when it is first needed, so that the parser finds
 * errors in the order they appear in the input.
 */
export class TokenStream {
    readonly #scanner: Scanner;

    /** The next token, once it has been scanned and until it is consumed. */
    #lookahead: Token | undefined;

    constructor(scanner: Scanner) {
        this.#scanner = scanner;
    }

    /**
     * Returns the next token without consuming it. At the end of the input, it
     * is the end token, which is never used up.
     *
     * @throws {InputError} If the next token is invalid.
     */
    peek(): Token {
        this.#lookahead ??= this.#scanner.nextToken();
        return this.#lookahead;
    }

    /**
     * Consumes and returns the next token.
     *
     * @throws {InputError} If the next token is invalid.
     */
    next(): Token {
        const token = this.peek();
        this.#lookahead = undefined;
        return token;
    }

    /**
     * Consumes and returns the next token, which must be of `kind`.
     *
     * @throws {InputError} If the next token is of another kind, or invalid.
     */
    expect(kind: TokenKind): Token {
        if (this.peek().kind !== kind) {
            throw this.unexpected(describeTokenKind(kind));
        }
        return this.next();
    }

    /**
     * Returns an error at the next token, which came where `expected` was
     * expected, such as `expected ")", but found "2"`.
     *
     * @param expected What was expected, such as `an expression`.
     * @throws {InputError} If the next token is invalid.
     */
    unexpected(expected: string): InputError {
        const token = this.peek();
        return new InputError(
            `expected ${expected}, but found ${describeToken(token)}`,
            token.position,
        );
    }
}
