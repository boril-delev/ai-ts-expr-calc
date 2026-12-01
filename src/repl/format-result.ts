/**
 * Formats a result the way JavaScript converts a number to a string, such as
 * `0.30000000000000004`, `NaN` or `1e+21`, except that negative zero is `-0`
 * rather than `0`.
 */
export function formatResult(value: number): string {
    return Object.is(value, -0) ? "-0" : String(value);
}
