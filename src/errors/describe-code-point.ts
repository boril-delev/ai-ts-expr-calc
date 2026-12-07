const VISIBLE = /^[\p{L}\p{N}\p{P}\p{S}]$/u;

export function describeCodePoint(codePoint: string): string {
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
