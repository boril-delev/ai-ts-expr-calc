// @ts-check
import { printers } from "prettier/plugins/estree";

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
