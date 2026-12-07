import { InputError } from "#/errors/input-error.ts";
import type { Scanner } from "#/scanning/scanner.ts";
import type { Token, TokenKind } from "#/scanning/token.ts";
import { describeToken, describeTokenKind } from "./describe-token.ts";

export class TokenStream {
    readonly #scanner: Scanner;

    #lookahead: Token | undefined;

    constructor(scanner: Scanner) {
        this.#scanner = scanner;
    }

    peek(): Token {
        this.#lookahead ??= this.#scanner.nextToken();
        return this.#lookahead;
    }

    next(): Token {
        const token = this.peek();
        this.#lookahead = undefined;
        return token;
    }

    expect(kind: TokenKind, expected?: string): Token {
        if (this.peek().kind !== kind) {
            throw this.unexpected(expected ?? describeTokenKind(kind));
        }
        return this.next();
    }

    unexpected(expected: string): InputError {
        const token = this.peek();
        return new InputError(
            `expected ${expected}, but found ${describeToken(token)}`,
            token.position,
        );
    }
}
