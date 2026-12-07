import { DEPTH_LIMITS, type DepthLimits } from "#/config/limits.ts";
import { InputError } from "#/errors/input-error.ts";
import type { Scanner } from "#/scanning/scanner.ts";
import type { Token, TokenKind } from "#/scanning/token.ts";
import { DepthMeter } from "#/syntax-tree/depth-meter.ts";
import type { Expression } from "#/syntax-tree/expression.ts";
import { describeToken, describeTokenKind } from "./describe-token.ts";
import { createGrammar, type Grammar } from "./grammar.ts";
import { TokenStream } from "./token-stream.ts";

const GRAMMAR: Grammar = createGrammar();

export class Parser {
    readonly tokens: TokenStream;

    readonly #grammar: Grammar;

    readonly #limits: DepthLimits;

    readonly #depthMeter = new DepthMeter();

    #nesting = 0;

    constructor(
        scanner: Scanner,
        grammar: Grammar = GRAMMAR,
        limits: DepthLimits = DEPTH_LIMITS,
    ) {
        this.tokens = new TokenStream(scanner);
        this.#grammar = grammar;
        this.#limits = limits;
    }

    parse(): Expression {
        const expression = this.parseExpression();
        const token = this.tokens.peek();
        if (token.kind === "close-paren") {
            throw new InputError(
                `unmatched ${describeToken(token)}`,
                token.position,
            );
        }
        this.expectAfterExpression("end");
        return expression;
    }

    parseExpression(precedence = 0): Expression {
        if (this.#nesting > this.#limits.nesting) {
            throw new InputError(
                "expression is nested too deeply",
                this.tokens.peek().position,
            );
        }
        this.#nesting++;
        try {
            const { prefix, infix } = this.#grammar;
            const prefixParselet = prefix.get(this.tokens.peek().kind);
            if (prefixParselet === undefined) {
                throw this.tokens.unexpected("an expression");
            }
            const prefixToken = this.tokens.next();
            let expression = this.#checkTreeDepth(
                prefixParselet.parse(this, prefixToken),
                prefixToken,
            );
            while (true) {
                const infixParselet = infix.get(this.tokens.peek().kind);
                if (
                    infixParselet === undefined ||
                    infixParselet.precedence <= precedence
                ) {
                    return expression;
                }
                const token = this.tokens.next();
                expression = this.#checkTreeDepth(
                    infixParselet.parse(this, expression, token),
                    token,
                );
            }
        } finally {
            this.#nesting--;
        }
    }

    expectAfterExpression(kind: TokenKind): Token {
        const expected = describeTokenKind(kind);
        // TODO: If an operator is ever only a prefix operator, such as a
        // square root, say which operators can go here, since "an operator"
        // would take in one that can't.
        return this.tokens.expect(
            kind,
            this.#grammar.infix.size > 0
                ? `an operator or ${expected}`
                : expected,
        );
    }

    #checkTreeDepth(expression: Expression, token: Token): Expression {
        if (this.#depthMeter.measure(expression) > this.#limits.tree) {
            throw new InputError(
                "operations are nested too deeply",
                token.position,
            );
        }
        return expression;
    }
}
