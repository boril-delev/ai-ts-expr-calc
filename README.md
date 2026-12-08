# expr-calc

An interactive REPL that calculates the result of arithmetic expressions.

## Behavior

- It calculates the result of an expression.
- An expression can use the last result, as `result`.
- It uses JavaScript's 64-bit floating-point numbers for calculations.
- The UI is an interactive REPL: the program prompts with `> `, the user types
  an expression (or `:quit` to exit), and the program prints the result. When
  it starts, it first prints a message about `:help` and `:quit`.

```text
Type ":help" for help or ":quit" to quit.
> 1 + 2 * 3
7
> 2 ** 3 ** 2
512
> -2 ** 2
-4
> 1 / 0
Infinity
> 1 + $
col 5: error: unexpected character "$"
> (1 + 2
col 7: error: unclosed parenthesis
col 1: note: parenthesis opened here
> :quit
```

Ctrl+D on an empty line and Ctrl+C end the REPL too, as does the end of piped
input. If its output is piped to a program that stops reading it, such as
`head`, the REPL ends too, without an error. In a terminal, the line can be
edited, and ↑ and ↓ go through the earlier lines.

### Commands

A line that starts with `:` is a command rather than an expression. Spaces and
tabs can go around it.

| Command              | Description                                 |
| -------------------- | ------------------------------------------- |
| `:help`              | Lists the commands, operators and variables |
| `:quit`              | Ends the REPL                               |
| `:tree <expression>` | Prints the syntax tree of the expression    |

The help lists the commands, then the operators, with a line for each level of
priority, then the variables:

```text
> :help
Commands:
  :help               show this help
  :quit               quit
  :tree <expression>  show the syntax tree of an expression

Operators, from the lowest priority to the highest:
  a + b, a - b  addition, subtraction
  a * b, a / b  multiplication, division
  +a, -a        unary plus, unary minus
  a ** b        exponentiation
  (a)           parentheses

Variables:
  result  the result of the last calculation
> :quit
```

The syntax tree shows how the operators of an expression group. Each operator is
shown by what it does, with its operands below it, each number the way results
are printed, and each variable as its keyword, such as `result`. Parentheses
aren't shown, since they only group:

```text
> :tree -2 ** 2 + 1
add
├── negate
│   └── power
│       ├── 2
│       └── 2
└── 1
> :tree (1 + 2) * 3
multiply
├── add
│   ├── 1
│   └── 2
└── 3
> :tree 1 + $
col 11: error: unexpected character "$"
> :quit
```

A command's name is made of letters, and its case matters. Whitespace between it
and its argument is optional, so `:tree(1 + 2)` is the same as `:tree (1 + 2)`.
An unknown command is an error, as is an argument to a command that takes none:

```text
> :foo
col 1: error: unknown command ":foo"; type ":help" for a list of commands
> :quit now
col 7: error: ":quit" takes no argument
> :quit
```

### Supported operations

`a` and `b` represent numbers.

| Operation | Name           |
| --------- | -------------- |
| `(a)`     | Parentheses    |
| `+a`      | Unary plus     |
| `-a`      | Unary minus    |
| `a + b`   | Addition       |
| `a - b`   | Subtraction    |
| `a * b`   | Multiplication |
| `a / b`   | Division       |
| `a ** b`  | Exponentiation |

From the highest priority to the lowest:

1. `(a)`
2. `a ** b`, which is right-associative
3. `+a` and `-a`
4. `a * b` and `a / b`, which are left-associative
5. `a + b` and `a - b`, which are left-associative

For example, `2 ** 3 ** 2` is `512`, `-2 ** 2` is `-4` and `(-2) ** 2` is `4`.
The right side of `**` can still start with `+` or `-`: `2 ** -1` is `0.5`.

### Supported numbers

A number is one or more digits (`0` to `9`), optionally followed by a `.` and
one or more digits. For example, `7`, `3.14` and `00.0100` are numbers, but
`.5` and `5.` are not.

- Leading and trailing `0`s are allowed
- No sign: `+` and `-` are treated as operators
- No other bases (such as hexadecimal or octal)
- No exponents (such as `1e3`)
- No numbers larger than the largest 64-bit floating-point number (about
  1.8 × 10³⁰⁸)

A number can't be followed right away by a letter, a digit or an underscore,
which is what an [identifier](#variables) is made of. `1a`, `2result` and `1e3`
are errors at the first such character, such as
`col 2: error: unexpected trailing characters after number` for `1a`.

A number is rounded to the nearest 64-bit floating-point number, so `0.1` is
not exact, and a number too small for one becomes `0`.

### Variables

A variable stands for a number. There is one so far: `result`, the result of
the last line that was calculated. It can go wherever a number can, such as in
`-result` or `2 ** result`. A line with an error doesn't change it, and neither
does a command. Before any line has been calculated, it has no value, and using
it is an error:

```text
> result + 1
col 1: error: "result" has no value yet
> 1 + 2
3
> result + 1
4
> result * result
16
> 1 +
col 4: error: expected an expression, but found the end of the input
> result
16
> results
col 1: error: unknown identifier "results"
> :quit
```

`result` is a keyword: an identifier that means something. An identifier is a
letter or an underscore (`_`), followed by any number of letters, digits (`0` to
`9`) and underscores, such as `x`, `x1`, `_x` or `a_b`. A digit can't start an
identifier, since it starts a number. The letters can be of any alphabet, and
case matters. An identifier is read as a whole, so `results` and `result2`
aren't `result` followed by `s` or `2`. One that isn't a keyword is an error,
such as `foo`, `Result`, `results` or `result2`.

### Whitespace

Spaces and tabs can go between numbers, identifiers, operators and parentheses,
and are ignored. They can't go inside a number, an identifier or a `**`: `1 2`,
`res ult` and `2 * * 3` are errors. Other whitespace, such as a no-break space,
is an error.

### Nesting

So that deeply nested input can't crash the program, both expressions and
operations can nest at most 1,000 levels deep:

- An expression in parentheses, or on the right of an operator, is nested one
  level deeper than the expression around it. So the `1` in `((1))`, `--1` and
  `2 ** 2 ** 1` is nested 2 levels deep, but no part of `1 - 2 - 3` is nested
  more than 1 level deep.
- An operation is nested in the operation that uses its result, so the
  operations of `1 - 2 - 3` nest 2 levels deep: the first `-` is nested in the
  second, which subtracts 3 from its result. So `1 + 1 + ... + 1` can have at
  most 1,000 additions. Parentheses don't nest operations.

Input nested too deeply is an error at the start of the expression that is
nested too deeply, or at the operator that nests the operations too deeply.
For example, a number in 1,001 pairs of parentheses prints
`col 1002: error: expression is nested too deeply`, and
`1 + 1 + ... + 1` with 1,001 additions prints
`col 4003: error: operations are nested too deeply`.

### Results

Results are printed the way JavaScript converts numbers to strings: `0.1 + 0.2`
prints `0.30000000000000004`, `1 / 0` prints `Infinity`, `0 / 0` prints `NaN`
and `10 ** 21` prints `1e+21`. The exception is negative zero, which prints
`-0` rather than `0`.

A result too large for a 64-bit float is `Infinity`, so `10 ** 400` prints
`Infinity`, even though a number that large is an error.

### Errors

Invalid input, including an empty line, prints an error along with its
position (the column where the error was found, counting from 1), as
`col <column>: error: <message>`, such as
`col 5: error: unexpected character "$"` for `1 + $`.

Notes can follow an error, each on a line of its own, as
`col <column>: note: <message>`. They point to other places in the input that
the error is about. For example, a parenthesis that is never closed is an error
at the end of the input, with a note at the parenthesis: `(1 + 2` prints
`col 7: error: unclosed parenthesis`, then
`col 1: note: parenthesis opened here`.

Columns count Unicode code points, so `🙂` is one column, but `é` written as
`e` and a combining accent is two. An error message shows a character that
isn't visible on its own (such as a no-break space) by its code point, such as
`U+00A0`.

## Usage

Requires [Node.js](https://nodejs.org/) 26 or later.

```bash
npm install
npm start
```

To install it as the `expr-calc` command:

```bash
npm link
```

## Development

| Command                 | Description                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------- |
| `npm start`             | Run the REPL                                                                          |
| `npm run lint`          | Type-check (TypeScript), lint (ESLint) and sort the imports                           |
| `npm test`              | Run the tests (Vitest)                                                                |
| `npm run test:watch`    | Run the tests in watch mode                                                           |
| `npm run test:coverage` | Run the tests with a coverage report, and fail below 100% coverage                    |
| `npm run format`        | Format all files (Prettier)                                                           |
| `npm run check`         | Lint, check the formatting and run the tests with coverage, without changing any file |

[AGENTS.md](AGENTS.md) describes the development workflow and conventions, and
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) describes how the code is
organized.
