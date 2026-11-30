// @ts-check
import { printers } from "prettier/plugins/estree";

/**
 * A Prettier plugin that gives the cases of a `switch` the same indentation as
 * the `switch` itself, which Prettier has no option for:
 *
 * ```js
 * switch (a) {
 * case 0:
 *     // ...
 * default:
 *     // ...
 * }
 * ```
 *
 * It wraps Prettier's own printer for JavaScript and TypeScript, and removes
 * the indentation that it puts around the cases.
 */

const { estree } = printers;

/** @type {import("prettier").Plugin} */
export default {
    printers: {
        estree: {
            ...estree,
            print(path, options, print, args) {
                const doc = estree.print(path, options, print, args);
                const { node } = path;
                if (
                    node.type !== "SwitchStatement" ||
                    node.cases.length === 0
                ) {
                    return doc;
                }
                // Prettier prints a switch as
                // [header, " {", indent([hardline, cases]), hardline, "}"].
                if (!Array.isArray(doc) || !doc.some(isIndent)) {
                    throw new Error(
                        "prettier-plugin-switch-case.js does not recognize how " +
                            "this version of Prettier prints a switch",
                    );
                }
                return doc.map((part) =>
                    isIndent(part) ? part.contents : part,
                );
            },
        },
    },
};

/**
 * @param {import("prettier").Doc} doc
 * @returns {doc is import("prettier").doc.builders.Indent}
 */
function isIndent(doc) {
    return (
        typeof doc === "object" && !Array.isArray(doc) && doc.type === "indent"
    );
}
