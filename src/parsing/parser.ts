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

/**
 * A Pratt parser: its grammar has a parselet for each kind of token that can
 * start an expression (a prefix parselet) or continue one after an operand
 * (an infix parselet). The parselets call `parseExpression` back to parse
 * their operands, at the precedence that their operators bind with.
 *
 * It rejects input nested deeper than its limits: expressions, since it
 * recurses once per level that they nest, and the operations of its syntax
 * tree, since the evaluator recurses once per level that they nest.
 */
export class Parser {
    readonly tokens: TokenStream;

    readonly #grammar: Grammar;

    readonly #limits: DepthLimits;

    readonly #depthMeter = new DepthMeter();

    /**
     * The number of calls to `parseExpression` in progress, which is the level
     * that the next one nests at.
     */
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

    /**
     * @throws {InputError} If the input is not one valid expression. The
     *     parser is not meant to be used after that.
     */
    parse(): Expression {
        const expression = this.parseExpression();
        const token = this.tokens.peek();
        // Each expression in parentheses consumes its own closing
        // parenthesis, so one after the whole expression closes nothing.
        if (token.kind === "close-paren") {
            throw new InputError(
                `unmatched ${describeToken(token)}`,
                token.position,
            );
        }
        this.expectAfterExpression("end");
        return expression;
    }

    /**
     * Parses an expression: an operand, then each infix operator after it and
     * its right operand, for as long as the operator has a higher precedence
     * than `precedence`. It stops before the first token that does not
     * continue the expression.
     *
     * The operand can start with a prefix operator whatever `precedence` is,
     * so that the operand of a tightly binding operator can still be negated,
     * as in `2 ** -1`.
     *
     * A call from a parselet, to parse an operand or an expression in
     * parentheses, nests one level deeper than the call that the parselet is
     * in. A call nested too deeply throws before scanning past the first token
     * of its expression. An operation nested too deeply is found once its
     * parselet returns it, after its operands.
     *
     * @param precedence The precedence that the infix operators must be
     *     higher than. The default, 0, takes in every one.
     * @throws {InputError} If the next tokens don't start a valid expression,
     *     if the expression is nested too deeply (at its first token), or if
     *     its operations are (at the operator that nests them too deeply).
     */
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

    /**
     * Consumes and returns the token of `kind` that ends an expression, such
     * as the `)` after an expression in parentheses. It is meant for after
     * `parseExpression` at the default precedence, which takes in every infix
     * operator.
     *
     * @throws {InputError} If the next token is of another kind. An infix
     *     operator could continue the expression there too, so the error says
     *     that one was expected as well, such as
     *     `expected an operator or ")", but found "2"`, unless the grammar has
     *     none.
     */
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

    /**
     * Returns `expression`, which a parselet parsed starting with `token`, if
     * its operations don't nest too deeply.
     *
     * @throws {InputError} At `token`, if they do.
     */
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
