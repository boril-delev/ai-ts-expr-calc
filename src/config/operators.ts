import type {
    BinaryOperator,
    UnaryOperator,
} from "#/syntax-tree/expression.ts";
import type { SymbolKind } from "./syntax.ts";

/**
 * The calculator's operators: what each one does, how tightly it binds and,
 * for an infix operator, how a chain of them groups. The parser builds its
 * operator parselets from here, so operators can be added, removed or given
 * another precedence here without changing the parser.
 */

/** A level of precedence: operators that bind equally tightly. */
export type OperatorLevel = PrefixOperatorLevel | InfixOperatorLevel;

/** Prefix operators, which come before their operand, such as `-` in `-2`. */
export interface PrefixOperatorLevel {
    readonly fixity: "prefix";
    readonly operators: OperatorsByKind<UnaryOperator>;
}

/** Infix operators, which come between their operands, such as `+` in `1 + 2`. */
export interface InfixOperatorLevel {
    readonly fixity: "infix";
    /** How a chain of the level's operators groups. */
    readonly associativity: Associativity;
    readonly operators: OperatorsByKind<BinaryOperator>;
}

/** What each operator of a level does, by the kind of token that it is. */
export type OperatorsByKind<Operator> = Readonly<
    Partial<Record<SymbolKind, Operator>>
>;

/**
 * How a chain of infix operators of the same precedence groups: from the
 * left, so that `1 - 2 - 3` is `(1 - 2) - 3`, or from the right, so that
 * `2 ** 3 ** 2` is `2 ** (3 ** 2)`.
 */
export type Associativity = "left" | "right";

/**
 * The operators, by level of precedence from the highest to the lowest: the
 * operators of a level bind more tightly than those of the levels after it.
 * Parentheses come before all of them, but the parser handles them itself.
 *
 * A kind of token can be both a prefix and an infix operator, such as
 * `"minus"`, but not two prefix or two infix operators.
 */
export const OPERATOR_LEVELS: readonly OperatorLevel[] = [
    {
        fixity: "infix",
        associativity: "right",
        operators: { power: "power" },
    },
    {
        fixity: "prefix",
        operators: { plus: "plus", minus: "negate" },
    },
    {
        fixity: "infix",
        associativity: "left",
        operators: { multiply: "multiply", divide: "divide" },
    },
    {
        fixity: "infix",
        associativity: "left",
        operators: { plus: "add", minus: "subtract" },
    },
];
