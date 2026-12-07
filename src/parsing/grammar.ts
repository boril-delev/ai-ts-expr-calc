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
    return Object.entries(record) as [Key, Value][];
}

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
