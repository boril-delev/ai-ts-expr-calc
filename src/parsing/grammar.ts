import { OPERATOR_LEVELS, type OperatorLevel } from "#/config/operators.ts";
import { type VariableInfo, VARIABLES } from "#/config/variables.ts";
import type { TokenKind } from "#/scanning/token.ts";
import type { Variable } from "#/syntax-tree/expression.ts";
import { GroupParselet } from "./parselets/group-parselet.ts";
import { InfixOperatorParselet } from "./parselets/infix-operator-parselet.ts";
import { NumberParselet } from "./parselets/number-parselet.ts";
import type { InfixParselet, PrefixParselet } from "./parselets/parselet.ts";
import { PrefixOperatorParselet } from "./parselets/prefix-operator-parselet.ts";
import { VariableParselet } from "./parselets/variable-parselet.ts";

export interface Grammar {
    readonly prefix: ReadonlyMap<TokenKind, PrefixParselet>;
    readonly infix: ReadonlyMap<TokenKind, InfixParselet>;
}

/**
 * Creates a grammar of numbers, the keywords of `variables`, expressions in
 * parentheses, and the operators of `levels`.
 *
 * The levels get precedences from the number of levels, for the first level,
 * down to 1, for the last, so that the operators of a level bind more tightly
 * than those of the levels after it.
 *
 * @throws {Error} If a kind of token would have two prefix parselets or two
 *     infix parselets, such as an operator that is in two levels.
 */
export function createGrammar(
    levels: readonly OperatorLevel[] = OPERATOR_LEVELS,
    variables: Readonly<Record<Variable, VariableInfo>> = VARIABLES,
): Grammar {
    const prefix = new Map<TokenKind, PrefixParselet>([
        ["number", new NumberParselet()],
        ["open-paren", new GroupParselet()],
    ]);
    for (const [variable, { keyword }] of entriesOf(variables)) {
        addParselet(prefix, "prefix", keyword, new VariableParselet(variable));
    }
    const infix = new Map<TokenKind, InfixParselet>();
    for (const [index, level] of levels.entries()) {
        const precedence = levels.length - index;
        switch (level.fixity) {
        case "prefix":
            for (const [kind, operator] of entriesOf(level.operators)) {
                addParselet(
                    prefix,
                    "prefix",
                    kind,
                    new PrefixOperatorParselet(operator, precedence),
                );
            }
            break;
        case "infix":
            for (const [kind, operator] of entriesOf(level.operators)) {
                addParselet(
                    infix,
                    "infix",
                    kind,
                    new InfixOperatorParselet(
                        operator,
                        precedence,
                        level.associativity,
                    ),
                );
            }
            break;
        }
    }
    return { prefix, infix };
}

function entriesOf<Key extends string, Value>(
    record: Readonly<Partial<Record<Key, Value>>>,
): [Key, Value][] {
    // `Object.entries` types the keys as strings, but they are `Key`s.
    return Object.entries(record) as [Key, Value][];
}

/**
 * @param fixity Whether `parselets` are prefix or infix parselets.
 * @throws {Error} If `parselets` already has a parselet for `kind`.
 */
function addParselet<Parselet>(
    parselets: Map<TokenKind, Parselet>,
    fixity: OperatorLevel["fixity"],
    kind: TokenKind,
    parselet: Parselet,
): void {
    if (parselets.has(kind)) {
        throw new Error(`two ${fixity} parselets for "${kind}" tokens`);
    }
    parselets.set(kind, parselet);
}
