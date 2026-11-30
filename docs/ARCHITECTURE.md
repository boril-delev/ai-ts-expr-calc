# Architecture

expr-calc turns a line of input into a result in stages. So far, only the
first stage, scanning, exists. The parser, the evaluator and the REPL come
next.

```text
line → Source → Scanner → tokens → (parser, later)
                   └→ InputError (message + Position)
```

## Folders

`src/main.ts` is the entry point, and the rest of `src/` is split into
folders. Each module with logic is tested by a `.test.ts` file at the same path
in `tests/`, such as `tests/scanning/cursor.test.ts` for
`src/scanning/cursor.ts`.

```text
src/
├── main.ts                     The entry point (a placeholder for now)
├── config/
│   └── syntax.ts               Every character and text of the syntax
├── errors/
│   ├── describe-code-point.ts  How an error message shows a code point
│   └── input-error.ts          InputError, an error in the input
├── source/
│   ├── position.ts             Position, a column in the input
│   └── source.ts               Source, the input line as code points
└── scanning/
    ├── cursor.ts               Cursor, the scanners' place in a Source
    ├── scanner.ts              Scanner, which splits a Source into tokens
    ├── token.ts                Token, the scanner's output
    └── token-scanners/
        ├── token-scanner.ts    TokenScanner, which scans one kind of token
        ├── end-scanner.ts      EndScanner, for the end of the input
        ├── number-scanner.ts   NumberScanner, for numbers
        └── symbol-scanner.ts   SymbolScanner, for operators and parentheses
```

## Syntax

`config/syntax.ts` holds every character and text of the syntax: the symbols
(and the kind of token that each one makes), the digits, the decimal point and
the whitespace. The scanners read them from there, so the syntax can change
there without changing the scanners. For example, adding `"×": "multiply"` to
`SYMBOLS` would make `×` a multiplication sign. Each token scanner also takes
its part of the syntax as constructor arguments, which default to the config,
so that tests can give it another syntax.

Tokens are told apart by their kind, not their text: the parser will look for
a `"power"` token rather than for `**`. So a symbol's text can change, and a
symbol can get alternatives, without changing the parser.

## Code points

Indexes and columns count Unicode code points, not the UTF-16 code units that
index a JavaScript string. `Source` splits the line once, with `Array.from`,
into one string per code point. Everything after that indexes the `Source`
(the scanners through a `Cursor`), never the string, and `Source.positionAt`
is the only place that turns an index (from 0) into a column (from 1).

Every character that the scanners accept is in the Basic Multilingual Plane,
so the column of an error would be the same in code units. Counting code
points still matters: an error shows the whole character (`"🙂"`, not half of
a surrogate pair), and nothing breaks if the syntax ever accepts other
characters. So the tests check the counting where it shows: in `Source`, in
`Cursor`, and in a `SymbolScanner` given symbols made of `🙂`.

## Errors

`InputError` is the only error that the user is meant to see: an error in the
input, with the `Position` where it was found. Its message leaves out the
position, starts in lowercase and has no final period, so that the REPL can
print both, such as `error at column 3: unexpected character "$"`. A message
shows a code point with `describeCodePoint`: in quotes if it is visible, and
otherwise by its value, such as `U+200B`. Any other error, such as the
`RangeError` that `Source` and `Cursor` throw for an index outside the source,
is a bug.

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
  64-bit float.
- `SymbolScanner` looks symbols up in a map from their text to their kind,
  trying the longest first, so `**` is one token rather than two `*`.
- `EndScanner` scans the end token at the end position. The end token
  consumes nothing, so once at the end, the scanner keeps returning it, and
  the parser never runs out of tokens.

To add a kind of token, write a `TokenScanner` for it and add it to the
`Scanner`'s list.

`Token` is a discriminated union on `kind`. The kinds are string literals
rather than an `enum` (Node.js only strips erasable syntax).

The scanner is lazy: the parser will call `nextToken` whenever it needs
another token, keeping one token of lookahead. So errors are found in the
order they appear: in `1 + * $`, the parser will reject the `*` before the
scanner ever reaches the `$`.
