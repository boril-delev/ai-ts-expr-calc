# expr-calc

An interactive REPL that calculates the result of arithmetic expressions.

## Behavior

- It calculates the result of an expression.
- It uses JavaScript's 64-bit floating-point numbers for calculations.
- The UI is an interactive REPL: the program prompts with `> `, the user types
  an expression (or `quit` to exit), and the program prints the result.

```text
> 1 + 2 * 3
7
> 2 ** 3 ** 2
512
> -2 ** 2
-4
> 1 / 0
Infinity
> quit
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

A number is one or more digits, optionally followed by a `.` and one or more
digits. For example, `7`, `3.14` and `00.0100` are numbers, but `.5` and `5.`
are not.

- Leading and trailing `0`s are allowed
- No sign: `+` and `-` are treated as operators
- No other bases (such as hexadecimal or octal)
- No exponents (such as `1e3`)

### Results

Results are printed the way JavaScript converts numbers to strings: `0.1 + 0.2`
prints `0.30000000000000004`, `1 / 0` prints `Infinity`, `0 / 0` prints `NaN`
and `10 ** 21` prints `1e+21`. The exception is negative zero, which prints
`-0` rather than `0`.

### Errors

Invalid input, including an empty line, prints an error along with its
position (the column where the error was found, counting from 1).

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

| Command                 | Description                                  |
| ----------------------- | -------------------------------------------- |
| `npm start`             | Run the REPL                                 |
| `npm run lint`          | Type-check (TypeScript) and lint (ESLint)    |
| `npm test`              | Run the tests (Vitest)                       |
| `npm run test:watch`    | Run the tests in watch mode                  |
| `npm run test:coverage` | Run the tests with a coverage report         |
| `npm run format`        | Format all files (Prettier)                  |
| `npm run check`         | Lint, check the formatting and run the tests |

[AGENTS.md](AGENTS.md) describes the development workflow and conventions, and
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) describes how the code is
organized.
