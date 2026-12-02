import { InputError } from "#/errors/input-error.ts";

/**
 * Runs `action`, and returns the message and column of the InputError that it
 * throws, so that a test can compare both at once.
 *
 * @throws {Error} If `action` throws nothing. Any other error that it throws
 *     is thrown again.
 */
export function inputErrorOf(action: () => unknown): {
    message: string;
    column: number;
} {
    try {
        action();
    } catch (error) {
        if (error instanceof InputError) {
            return { message: error.message, column: error.position.column };
        }
        throw error;
    }
    throw new Error("The action did not throw");
}
