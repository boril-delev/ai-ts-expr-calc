import type { Scanner } from "#/scanning/scanner.ts";
import type { Expression } from "#/syntax-tree/expression.ts";
import { createGrammar, type Grammar } from "./grammar.ts";
import { TokenStream } from "./token-stream.ts";

/**
 * The grammar that a parser uses by default: numbers, expressions in
 * parentheses, and the operators of the config.
 */
const GRAMMAR: Grammar = createGrammar();

/**
 * Parses the tokens of an input into an expression.
 *
 * It is a Pratt parser: its grammar has a parselet for each kind of token
 * that can start an expression (a prefix parselet) or continue one after an
 * operand (an infix parselet). The parselets call `parseExpression` back to
 * parse their operands, at the precedence that their operators bind with.
 */
export class Parser {
    /** The tokens of the input, which the parselets read too. */
    readonly tokens: TokenStream;

    readonly #grammar: Grammar;

    /** @param grammar The parselets to use, by the kind of token they parse. */
    constructor(scanner: Scanner, grammar: Grammar = GRAMMAR) {
        this.tokens = new TokenStream(scanner);
        this.#grammar = grammar;
    }

    /**
     * Parses the whole input as one expression.
     *
     * @throws {InputError} If the input is not one valid expression. The
     *     parser is not meant to be used after that.
     */
    parse(): Expression {
        const expression = this.parseExpression();
        this.tokens.expect("end");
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
     * @param precedence The precedence that the infix operators must be
     *     higher than. The default, 0, takes in every one.
     * @throws {InputError} If the next tokens don't start a valid expression.
     */
    // TODO: Limit how deeply expressions can nest. Thousands of nested
    // parentheses, prefix operators or right-associative operators overflow
    // the call stack, which throws a RangeError rather than an InputError.
    parseExpression(precedence = 0): Expression {
        const { prefix, infix } = this.#grammar;
        const prefixParselet = prefix.get(this.tokens.peek().kind);
        if (prefixParselet === undefined) {
            throw this.tokens.unexpected("an expression");
        }
        let expression = prefixParselet.parse(this, this.tokens.next());
        while (true) {
            const infixParselet = infix.get(this.tokens.peek().kind);
            if (
                infixParselet === undefined ||
                infixParselet.precedence <= precedence
            ) {
                return expression;
            }
            const token = this.tokens.next();
            expression = infixParselet.parse(this, expression, token);
        }
    }
}
