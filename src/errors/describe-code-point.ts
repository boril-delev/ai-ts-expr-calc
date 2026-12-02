const VISIBLE = /^[\p{L}\p{N}\p{P}\p{S}]$/u;

/**
 * Describes a code point for an error message: in quotes if it is visible on
 * its own, such as "x" or "🙂", and otherwise as "U+" and its hexadecimal
 * value, such as U+200B for a zero-width space.
 *
 * @throws {RangeError} Unless `codePoint` is one code point.
 */
export function describeCodePoint(codePoint: string): string {
    // `codePointAt` returns `undefined` for an empty string, and the first
    // code point of a string of more than one.
    const value = codePoint.codePointAt(0);
    if (value === undefined || String.fromCodePoint(value) !== codePoint) {
        throw new RangeError(
            `${JSON.stringify(codePoint)} is not one code point`,
        );
    }
    if (VISIBLE.test(codePoint)) {
        return `"${codePoint}"`;
    }
    return `U+${value.toString(16).toUpperCase().padStart(4, "0")}`;
}
