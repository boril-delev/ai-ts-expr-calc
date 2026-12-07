export function formatResult(value: number): string {
    return Object.is(value, -0) ? "-0" : String(value);
}
