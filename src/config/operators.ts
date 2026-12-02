import type {
    BinaryOperator,
    UnaryOperator,
} from "#/syntax-tree/expression.ts";
import type { SymbolKind } from "./syntax.ts";

/**
 * The calculator's operators: what each one does, how tightly it binds and,
 * for an infix operator, how a chain of them groups. The parser builds its
 * operator parselets from here, and the help its list of operators, so
 * operators can be added, removed or given another precedence here without
 * changing either.
 */

export type OperatorLevel = PrefixOperatorLevel | InfixOperatorLevel;

export interface PrefixOperatorLevel {
    readonly fixity: "prefix";
    readonly operators: OperatorsByKind<UnaryOperator>;
}

export interface InfixOperatorLevel {
    readonly fixity: "infix";
    readonly associativity: Associativity;
    readonly operators: OperatorsByKind<BinaryOperator>;
}

export type OperatorsByKind<Operator> = Readonly<
    Partial<Record<SymbolKind, Operator>>
>;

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

/** What the help calls each operator. */
export const OPERATOR_NAMES: Readonly<
    Record<UnaryOperator | BinaryOperator, string>
> = {
    plus: "unary plus",
    negate: "unary minus",
    add: "addition",
    subtract: "subtraction",
    multiply: "multiplication",
    divide: "division",
    power: "exponentiation",
};
