/** Letters, numbers, punctuation and symbols: code points visible on their own. */
const VISIBLE = /^[\p{L}\p{N}\p{P}\p{S}]$/u;

/**
 * Describes a code point for an error message: in quotes if it is visible on
 * its own, such as "x" or "🙂", and otherwise as "U+" and its hexadecimal
 * value, such as U+200B for a zero-width space.
 */
export function describeCodePoint(codePoint: string): string {
    if (VISIBLE.test(codePoint)) {
        return `"${codePoint}"`;
    }
    // `codePointAt` returns `undefined` only for an empty string.
    const value = codePoint.codePointAt(0) ?? 0;
    return `U+${value.toString(16).toUpperCase().padStart(4, "0")}`;
}
