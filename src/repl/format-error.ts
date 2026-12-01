import type { InputError } from "#/errors/input-error.ts";

/**
 * Formats an error in the input with the column where it was found, such as
 * `error at column 3: unexpected character "$"`.
 */
export function formatError(error: InputError): string {
    return `error at column ${String(error.position.column)}: ${error.message}`;
}
