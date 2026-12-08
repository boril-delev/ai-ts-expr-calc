# Architecture

expr-calc turns a line of input into a result in stages: scanning, which splits
the line into tokens, parsing, which turns the tokens into a syntax tree, and
evaluating, which calculates the tree's value. A `Calculator` takes a line
through all three, and keeps the values of the variables between lines, such as
`result`, which it sets to each line's result. The REPL reads the lines and
prints their results.

```text
       ┌────────────────────── Calculator ───────────────────────┐
line → Source → Scanner → tokens → Parser → Expression → Evaluator → number
                   └→ InputError ←───┴───────────────────────┘ ↑       │
                      (message + Position + Notes)         variables ←─┘
```

## Folders

`src/main.ts` is the entry point, and the rest of `src/` is split into
folders. Each module with logic is tested by a `.test.ts` file at the same path
in `tests/`, such as `tests/scanning/cursor.test.ts` for
`src/scanning/cursor.ts`. The tests must cover every statement, branch,
function and line of `src/`, or `npm run test:coverage` fails. The exception
is `main.ts`, which `tests/main.test.ts` runs in a child process, where
coverage doesn't see it.

What several test files share is in `tests/helpers/`, which they import
through the `#tests/` alias:

- `syntax-tree.ts` builds syntax trees with `number`, `variable`, `unary` and
  `binary`, and shows one as an S-expression, such as `(add result (negate 2))`,
  with `toSExpression`.
- `input-error.ts` has `inputErrorOf`, which returns the message and column of
  the `InputError` that a function throws, and those of its notes, if it has
  any.
- `output.ts` has `Output`, a stream that collects what is written to it.
- `repl.ts` has `wholeSession`, which runs a REPL on some input and returns what
  it wrote, and `session`, which leaves out the initial message.

```text
src/
├── main.ts                              The entry point, which runs the REPL
├── config/
│   ├── limits.ts                        How deeply the input can nest
│   ├── operators.ts                     The operators, by level of precedence
│   ├── repl.ts                          The REPL's messages, prompt and commands
│   ├── syntax.ts                        Every character and text of the syntax
│   └── variables.ts                     The variables, and their keywords
├── errors/
│   ├── describe-code-point.ts           How an error message shows a code point
│   ├── input-error.ts                   InputError, an error in the input
│   └── note.ts                          Note, another place an error points to
├── source/
│   ├── position.ts                      Position, a column in the input
│   └── source.ts                        Source, the input as code points
├── scanning/
│   ├── cursor.ts                        Cursor, the scanners' place in a Source
│   ├── scanner.ts                       Scanner, which splits a Source into tokens
│   ├── token.ts                         Token, the scanner's output
│   └── token-scanners/
│       ├── token-scanner.ts             TokenScanner, which scans one kind of token
│       ├── end-scanner.ts               EndScanner, for the end of the input
│       ├── identifier-scanner.ts        IdentifierScanner, for identifiers
│       ├── number-scanner.ts            NumberScanner, for numbers
│       └── symbol-scanner.ts            SymbolScanner, for operators and parentheses
├── parsing/
│   ├── describe-token.ts                How an error message shows a token
│   ├── grammar.ts                       Grammar, the parselets by kind of token
│   ├── parser.ts                        Parser, which turns tokens into an Expression
│   ├── token-stream.ts                  TokenStream, the parser's place in the tokens
│   └── parselets/
│       ├── parselet.ts                  PrefixParselet and InfixParselet
│       ├── group-parselet.ts            GroupParselet, for parentheses
│       ├── infix-operator-parselet.ts   InfixOperatorParselet, for infix operators
│       ├── number-parselet.ts           NumberParselet, for numbers
│       ├── prefix-operator-parselet.ts  PrefixOperatorParselet, for prefix operators
│       └── variable-parselet.ts         VariableParselet, for variables
├── syntax-tree/
│   ├── depth-meter.ts                   DepthMeter, which measures how deep a tree is
│   └── expression.ts                    Expression, the parser's output
├── evaluating/
│   ├── calculator.ts                    Calculator, which runs every stage on a line
│   ├── evaluator.ts                     Evaluator, which calculates an Expression
│   └── operations.ts                    How each operator calculates its result
└── repl/
    ├── format-error.ts                  How the REPL prints an InputError
    ├── format-help.ts                   How the REPL prints its help
    ├── format-result.ts                 How the REPL prints a result
    ├── format-tree.ts                   How the REPL prints a syntax tree
    ├── parse-command.ts                 parseCommand, which parses a command
    ├── prompt-for-lines.ts              promptForLines, the loop that reads lines
    └── repl.ts                          Repl, which handles each line
```

## Syntax

`config/syntax.ts` holds every character and text of the syntax: the symbols
and the keywords (and the kind of token that each one makes), the characters of
identifiers, the digits, the decimal point and the whitespace. The scanners read
them from there, so the syntax can change there without changing the scanners.
For example, adding `"×": "multiply"` to `SYMBOLS` would make `×` a
multiplication sign, and adding `ans: "result"` to `KEYWORDS` would make `ans`
another keyword for `result`. Each token scanner also takes its part of the
syntax as constructor arguments, which default to the config, so that tests can
give it another syntax.

An identifier is a code point that `isIdentifierStart` accepts (a letter or an
underscore), then any code points that `isIdentifierPart` accepts (letters,
underscores and digits). Its digits are those of numbers, `DIGITS`, so that the
two agree on what a digit is, and a digit can't start an identifier, since it
starts a number.
A keyword is an identifier that means something, such as `result`. `KEYWORDS`
maps the text of each keyword to the kind of token that it makes, as `SYMBOLS`
does for symbols. So that a token's kind says which it is, the kinds of symbols
and keywords must differ, and no symbol can start with what starts an
identifier. The config's tests check both.

The whitespace is checked with `isWhitespace`, by both the `Scanner`, which
skips it between tokens, and the REPL, which ignores it around a command. So
the two agree on what whitespace is, and it can change in one place.

Tokens are told apart by their kind, not their text: the parser looks for a
`"power"` token rather than for `**`. So the text of a symbol or a keyword can
change, and either can get alternatives, without changing the parser.

## Code points

Indexes and columns count Unicode code points, not the UTF-16 code units that
index a JavaScript string. `Source` splits the line once, with `Array.from`,
into one string per code point. Everything after that indexes the `Source`
(the scanners through a `Cursor`), never the string, and `Source.positionAt`
is the only place that turns an index (from 0) into a column (from 1).

A `Source` can also hold just the rest of a line, such as the argument of a
command. It then takes the position that its text starts at, and
`Source.positionAt` counts from there, so that the errors in it get their column
in the whole line. `Cursor.rest` makes such a `Source` of what is left after the
cursor.

Every character that the scanners accept in a token is in the Basic
Multilingual Plane, so the column of an error would be the same in code units.
The `IdentifierScanner` reads letters outside it, such as `𝐱`, but only in an
identifier that it rejects, at the identifier's start. Counting code points
still matters: an error shows the whole character (`"🙂"`, not half of a
surrogate pair), and nothing breaks if the syntax ever accepts other
characters. So the tests check the counting where it shows: in `Source`, in
`Cursor`, in a `SymbolScanner` given symbols made of `🙂`, and in an
`IdentifierScanner` given keywords made of `𝐱`.

## Errors

`InputError` is the only error that the user is meant to see: an error in the
input, with the `Position` where it was found. Its message leaves out the
position, starts in lowercase and has no final period, so that the REPL can
print both, such as `col 3: error: unexpected character "$"`.

An `InputError` can also have notes. Each is a `Note`, with a message and a
`Position` of its own, that points to another place in the input that the
error is about, such as the `(` of an unclosed parenthesis. Its message follows
the same rules, and the REPL prints it on a line of its own after the error,
such as `col 1: note: parenthesis opened here`.

A message shows a code point with `describeCodePoint`: in quotes if it is visible, and
otherwise by its value, such as `U+200B`. Any other error, such as the
`RangeError` that `Source` and `Cursor` throw for an index outside the source,
is a bug, and ends the REPL with its stack trace.

## Scanning

`Scanner.nextToken` skips whitespace, then asks its token scanners, in order,
to scan the next token, and returns the first token it gets. If none of them
scans one, the next code point is an unexpected character.

A `TokenScanner` scans one kind of token at a `Cursor`, which the token
scanners share and move forward. If no token of its kind starts there, it
returns `undefined` without moving the cursor. If one starts there but is
invalid, such as `5.`, it throws an `InputError`. There is one for each kind
of token:

- `NumberScanner` scans digits, then optionally a decimal point and more
  digits. It also works out the number's value with `Number`, after rewriting
  the number with ASCII digits and `.`, and rejects a number too large for a
  64-bit float. A number can't run into an identifier: if a code point that
  `isIdentifierPart` accepts follows the number, such as the `a` of `1a`, the
  scanner skips all such code points and rejects them as trailing characters,
  at the first of them. So `1e3` and `2result` are errors, rather than a number
  followed by an identifier.
- `IdentifierScanner` scans an identifier, which it reads whole, so `results`
  and `result2` are each one identifier, rather than `result` and `s` or `2`.
  It looks the identifier up in
  a map from the text of each keyword to its kind, and rejects one that isn't a
  keyword as an unknown identifier. A map, unlike an object, has no inherited
  keys, such as `constructor`.
- `SymbolScanner` looks symbols up in a map from their text to their kind,
  trying the longest first, so `**` is one token rather than two `*`.
- `EndScanner` scans the end token at the end position. The end token
  consumes nothing, so once at the end, the scanner keeps returning it, and
  the parser never runs out of tokens.

To add a kind of token, write a `TokenScanner` for it and add it to the
`Scanner`'s list.

`Token` is a discriminated union on `kind`. The kinds are string literals
rather than an `enum` (Node.js only strips erasable syntax).

The scanner is lazy: the parser calls `nextToken`, through its `TokenStream`,
only when it needs another token, keeping one token of lookahead. So errors
are found in the order they appear: in `1 + * $`, the parser rejects the `*`
before the scanner ever reaches the `$`.

## Syntax tree

The parser's output is an `Expression`, a tree for the evaluator to calculate.
Like `Token`, it is a discriminated union on `kind`:

- `NumberExpression` holds a number's value.
- `VariableExpression` holds the variable that a keyword refers to, such as
  `result`, and the keyword's position in the input. It is the only node with
  a position, because the evaluator reports an error in it if the variable has
  no value.
- `UnaryExpression` holds an operator and its operand, such as `-2`.
- `BinaryExpression` holds an operator and its two operands, such as `1 + 2`.

A node holds what its operator does, such as `"negate"` or `"add"`, rather
than the kind of its token, because one kind of token can do different things:
`-` is `"negate"` before an operand and `"subtract"` between two. Likewise, a
variable node holds the variable rather than the kind of its keyword.
Parentheses leave no node: they only shape the tree. The tree has its own folder
because the config and the evaluator use it too.

`operandsOf` returns the operands of any kind of node, for code that doesn't
need to know which operand is which, such as `formatTree` in the REPL.
`DepthMeter` uses it to measure how deep a tree is: a number or a variable is 0
levels deep, and an operation is one level deeper than its deepest operand. It remembers the
depth of each node that it measures, so that the parser can measure each
operation as it builds it, in constant time, without measuring the operation's
operands again.

## Parsing

`Parser` is a Pratt parser. Its `Grammar` maps kinds of token to parselets,
each of which parses one kind of construct, much as each token scanner scans
one kind of token:

- A `PrefixParselet` parses an expression that starts with its token:
  `NumberParselet` parses a number, `VariableParselet` a keyword that refers to
  a variable, `GroupParselet` an expression in parentheses, and
  `PrefixOperatorParselet` an operator such as the `-` of `-2`, with its
  operand.
- An `InfixParselet` parses the rest of an expression that continues with its
  token after an operand: `InfixOperatorParselet` parses an operator such as
  the `+` of `1 + 2`, with its right operand.

`Parser.parseExpression(precedence)` parses an operand with the prefix
parselet of the next token. Then, for as long as the next token has an infix
parselet with a higher precedence than `precedence`, it hands that parselet
the expression so far, as its left operand. The parselets call
`parseExpression` back to parse their operands: at their operator's
precedence, or at 0, which takes in every operator, for an expression in
parentheses. `Parser.parse` parses the whole input at 0, then expects the end
of the input.

The parser and its parselets share a `TokenStream`, much as the token scanners
share a `Cursor`. It holds the one token of lookahead, and `expect` consumes a
token of a given kind or throws an `InputError` that says what was expected:
that kind, or what the caller tells it.

To parse another kind of construct, such as a function call, write a parselet
for it and add it to the grammar in `createGrammar`. Like the token scanners,
`Parser` and `createGrammar` take their part of the syntax (the grammar, the
levels of operators and the variables) as arguments, which default to the
config, so that tests can give them another syntax.

### Operators

`config/operators.ts` lists the operators by level of precedence, from the
highest to the lowest, as the README does. A level holds either prefix or
infix operators, and maps the kind of token of each one to what it does: the
`"minus"` kind does `"negate"` as a prefix operator and `"subtract"` as an
infix one. `createGrammar` makes a parselet of each operator, and gives the
levels precedences from the number of levels down to 1, so that the operators
of a level bind more tightly than those of the levels after it: `**` gets 4,
`+a` and `-a` get 3, `*` and `/` get 2, and `+` and `-` get 1. The README's
rules follow from that:

- An infix operator parses its right operand at its own precedence if it is
  left-associative, so the operand stops at an operator of the same level:
  `1 - 2 - 3` is `(1 - 2) - 3`. If it is right-associative, it parses it at
  one less, so the operand takes such an operator in: `2 ** 3 ** 2` is
  `2 ** (3 ** 2)`.
- A prefix operator parses its operand at its own precedence, so `-2 ** 2` is
  `-(2 ** 2)`, but `-2 * 3` is `(-2) * 3`.
- Any operand can start with a prefix operator, whatever the precedence, so
  the right operand of `**` can still be negated: `2 ** -1` is `2 ** (-1)`.

To add an operator, add its symbol to `SYMBOLS`, what it does to
`UnaryOperator` or `BinaryOperator` in the syntax tree, both its kind of token
and what it does to a level of `OPERATOR_LEVELS`, what the help calls it to
`OPERATOR_NAMES`, and how to calculate it to `OPERATIONS` in the evaluator.

The parser's tests also check these rules on syntax trees that fast-check
generates from numbers and the operators of `OPERATOR_LEVELS`. A printer in the
tests works out from the levels which parentheses a tree needs and prints it
with only those. The parser must then parse the text back into the same tree.
They do so with the levels as they are, and in any order and with any
associativity, so they also cover a new operator, or a change to the levels.

### Variables

`config/variables.ts` holds `VARIABLES`, a record over `Variable` in the syntax
tree, so that TypeScript rejects a variable that isn't in it. It holds the kind
of the keyword that refers to each variable, and what the help says that the
variable holds. `createGrammar` gives each variable a `VariableParselet` for the
kind of its keyword, which makes a `VariableExpression` at the keyword's
position. So the parser tells keywords apart by kind, as it does operators, and
a keyword that means something else could get a parselet of its own.

To add a variable, add it to `Variable` in the syntax tree, a keyword for it to
`KEYWORDS`, the kind of that keyword and its description to `VARIABLES`, and
give it its value in the `Calculator`.

### Parse errors

A parse error says what the parser expected and what it found instead, at the
position of the token it found, such as `expected an expression, but found ")"`.
`describeToken` shows the token by its text in quotes, or as "the end of the
input". `describeTokenKind` shows an expected kind of token by the text of the
symbol or keyword that makes it, which it looks up in `SYMBOLS` with `symbolOf`
or in `KEYWORDS` with `keywordOf`, so that the parser never contains the text
of either.

An expression ends with a token of its own: the whole input with the end of
the input, which `Parser.parse` expects, and an expression in parentheses with
`)`, which `GroupParselet` expects. Both parse the expression at precedence 0,
which takes in every infix operator, so an operator could also go where they
expect that token. They expect it with `Parser.expectAfterExpression`, whose
error says so, such as `expected an operator or ")", but found "2"`, unless the
grammar has no infix operators.

When the parentheses don't match, each of the two finds the token that ends
the other instead, and they mirror each other:

- Each expression in parentheses consumes its own `)`, so a `)` after the
  whole expression closes nothing. `Parser.parse` rejects it as
  `unmatched ")"`.
- The end of the input after an expression in parentheses leaves the
  parenthesis open. `GroupParselet` rejects it as an `unclosed parenthesis` at
  the end of the input, with a note at the `(`. Of several unclosed
  parentheses, the innermost one is reported, since its parselet finds the end
  of the input first.

Where an expression is expected, a `)` is a token that can't start one, even
if it closes nothing, so `1 + )` is `expected an expression, but found ")"`.

### Depth limits

The parser and the evaluator are recursive, and so is the REPL's `formatTree`,
so input nested a few thousand levels deep would overflow the call stack, which
throws a `RangeError`, a bug, rather than an `InputError`. So the parser rejects
input nested deeper than its `DepthLimits`, which default to `DEPTH_LIMITS` in
`config/limits.ts`, well below that. Like the grammar, they are an argument of
`Parser`, so that tests can give it smaller ones.

There are two limits, because the parser's recursion and the depth of the tree
don't limit each other: parentheses make the parser recurse without making the
tree deeper, and `parseExpression` builds a chain of left-associative
operators in a loop, which makes the tree deeper without making the parser
recurse.

- `nesting` limits how deeply calls to `parseExpression` nest. A parselet
  calls it for an expression in parentheses, the operand of a prefix operator
  or the right operand of an infix operator, one level deeper than the call
  that the parselet is in. `parseExpression` counts the calls in progress, and
  one nested too deeply throws at the first token of its expression, before
  scanning past it.
- `tree` limits how deep the syntax tree is, which is how deeply the evaluator
  and `formatTree` recurse. `parseExpression` measures each expression that a
  parselet returns with a `DepthMeter`, and if it is too deep, throws at the
  parselet's token, which is the operator that nests the operations too deeply.
  It can only measure an operation once its operands are parsed, so an error in
  its right operand, or in the token after that, is found first, even though the
  operator comes before it.

## Evaluating

`Evaluator.evaluate` calculates the value of an `Expression` with a `switch` on
the kind of node: a number is its value, a variable is the value that it has,
and an operator applies its operation to the values of its operands. TypeScript
checks that the `switch` handles every kind of node. The evaluator evaluates the
left operand before the right, so that the first error in the input is the one
reported, as with the scanner and the parser.

The evaluator keeps nothing between expressions: `evaluate` takes the values of
the variables as an argument, a map without an entry for a variable that has no
value.

`evaluating/operations.ts` holds `OPERATIONS`: a function for each thing that
an operator does, such as `"negate"` or `"add"`. They are records over
`UnaryOperator` and `BinaryOperator`, so TypeScript rejects an operator without
an operation. Like the parser with its grammar, the `Evaluator` takes its
operations as an argument, which defaults to `OPERATIONS`, so that tests can
give it others.

The operations are JavaScript's arithmetic on 64-bit floats, which never
throws: `1 / 0` is `Infinity`, `0 / 0` is `NaN`, and a result too large for a
float, such as that of `10 ** 400`, is `Infinity`. So the only error in
evaluating is a variable without a value, such as `result` before the first
result. The evaluator throws it at the variable's position, which is why a
`VariableExpression`, unlike the other nodes, has one.

The evaluator is recursive, once per level of the tree, so a tree thousands of
levels deep would overflow the call stack. The parser doesn't build trees that
deep: it limits their depth (see [Depth limits](#depth-limits)).

## Calculator

`Calculator.calculate` takes a line through every stage: it makes a `Source` of
the line, a `Scanner` of the source and a `Parser` of the scanner, then has its
`Evaluator` calculate the parser's tree. It passes on the stages'
`InputError`s. The scanner and the parser hold their place in the line, so
each line gets new ones, and the evaluator keeps nothing between lines, so one
calculator can calculate any number of them.

What the calculator keeps between lines is the values of the variables. Once it
has evaluated a line, it makes the result the value of `result`, for the lines
after it. A line with an error throws before that, so it leaves `result` as it
was. `Calculator.parse` takes a `Source` through only the stages before
evaluating, and returns its syntax tree, so it uses and changes no variable. The
REPL uses the calculator rather than the stages themselves.

## REPL

`src/main.ts` runs a `Repl` on stdin and stdout. The REPL has three parts:

- `promptForLines` is the loop: it writes the prompt, reads a line with
  Node.js's `readline`, hands the line to a handler, and repeats until the
  handler returns `"stop"`, the input ends or the output is closed (see below).
  When the input ends, it writes a newline, so that the shell's prompt starts on
  a line of its own. In a terminal, `readline` also lets the user edit the line
  and go back through earlier ones, and Ctrl+D (on an empty line) and Ctrl+C end
  the input.
- `Repl` is the handler. If the line is a command, it runs the command.
  Otherwise, it has its `Calculator` calculate the line, and prints the result
  with `formatResult`. It prints an `InputError` in either with `formatError`,
  which puts each of the error's notes on a line of its own after it. Results
  and errors go to the same output, so they stay in order.
- `parseCommand` tells commands from expressions: a line that starts with the
  prefix, after any whitespace, is a command, and any other isn't. It reads the
  name after the prefix with a `Cursor` over a `Source` of the line, as the
  token scanners read tokens, so its `InputError`s, such as that for an unknown
  command, get their column in the line. A name is made of letters, and as
  between tokens, whitespace after it is optional. What follows the name is the
  command's argument, which `parseCommand` returns as a `Source` that keeps its
  columns in the line, or rejects if the command takes none.

`Repl.run` prints the initial message before it calls `promptForLines`. If the
output is closed by then, the write's error comes only after `promptForLines`
has started to listen for it (see below).

`config/repl.ts` holds the messages, the prompt, the prefix and the commands.
`COMMANDS` maps the name of each command to what it does, as `SYMBOLS` does for
symbols, and to its description. It also names the parameter of a command that
takes an argument, such as the `expression` of `:tree`. To add a command, add
what it does to `Command`, its name, description and any parameter to
`COMMANDS`, and how to do it to the `Repl`'s actions, where TypeScript rejects a
command without an action. An action gets the command's argument, and can throw
an `InputError` in it.

`formatHelp` makes the help of the config, so that the help can't fall behind:
it lists the commands of `COMMANDS`, then the operators, with a line for each
level of `OPERATOR_LEVELS`, from the last to the first, so that the operators
that bind most tightly come last. It finds an operator's symbols in `SYMBOLS`,
by the kind of token that the level gives it, and its name in `OPERATOR_NAMES`,
a record over `UnaryOperator` and `BinaryOperator`, so that TypeScript rejects
an operator without a name. Parentheses are in no level, so it adds them itself,
at the end. Last, it lists the variables of `VARIABLES`, each with its
description and the keywords of `KEYWORDS` that make the kind of its keyword.

`formatTree` shows the syntax tree that `Calculator.parse` returns for the
argument of `:tree`. It walks the tree with `operandsOf`, so it doesn't need to
know the kinds of operation, and labels each operation with what its operator
does, and each variable with what it is, such as `result`.

`promptForLines` handles each line in readline's `"line"` event, as soon as
readline reads it, rather than with `for await (const line of lines)`. The
async iterator lets readline read ahead: at the end of the input, readline
closes even with lines still waiting, and prompting for them then throws.
Handling each line in the event also gives each line of a paste its result
right after it. readline still emits the lines that it had read when `:quit`
closed it, so `promptForLines` ignores them.

An error other than an `InputError` is a bug. `promptForLines` closes
readline, which restores the terminal's mode, and `Repl.run` rejects with the
error, which ends the program with its stack trace.

Whatever reads the output, such as `head`, can close it while the REPL runs.
Writing to it then fails with EPIPE (a broken pipe), which Node.js reports after
the write, with an `"error"` event on the output. Without a listener, the event
would end the program with a stack trace. So `promptForLines` listens for it,
and on EPIPE, stops quietly, without the final newline, as nothing that it
writes can be read anymore. Any other error of the output ends the REPL as a bug
does. The listener stays after `promptForLines` stops, and ignores the errors
that come then: a write's error can come after the lines have ended, such as for
the newline at the end of the input, and `process.stdout`, unlike other streams,
carries on after an error, so each later write fails with an error of its own.

Once the REPL ends, `main.ts` destroys stdin. After `:quit`, or once the output
is closed, a stdin that hasn't ended, such as a pipe that another process keeps
open, would otherwise keep the process running. It doesn't call `process.exit`,
which could cut off output that is still being written to a pipe.

The tests run the REPL on in-memory streams, which readline doesn't treat as a
terminal: it doesn't echo the input, but still writes the prompts.
`tests/main.test.ts` runs `src/main.ts` in a child process, with Node.js itself,
so it also checks what Vitest doesn't: that Node.js runs the `.ts` files and
resolves the `#/` imports, and that the REPL ends quietly when whatever reads
the real stdout closes it.

`tests/readme.test.ts` checks that the README's example sessions show what the
REPL prints, so that the README can't fall behind. It takes each `text` code
block in the README that starts with the initial message, or with the prompt if
it leaves the message out, as a session, runs a REPL on what follows each prompt,
and expects the session without that input, which only a terminal echoes.
