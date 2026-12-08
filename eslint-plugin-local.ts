import { ESLintUtils, type TSESLint } from "@typescript-eslint/utils";
import ts from "typescript";

const ALL_EXPORTS = "*";

type ImportedNames = ReadonlyMap<string, ReadonlySet<string>>;

const importedNamesByProgram = new WeakMap<ts.Program, ImportedNames>();

const noUnusedExports = ESLintUtils.RuleCreator.withoutDocs({
    meta: {
        type: "problem",
        messages: {
            unused: '"{{name}}" is exported, but no other module imports it',
        },
        schema: [],
        defaultOptions: [],
    },
    create(context) {
        const services = ESLintUtils.getParserServices(context);
        const { program } = services;
        const checker = program.getTypeChecker();
        return {
            Program(node) {
                const sourceFile = services.esTreeNodeToTSNodeMap.get(node);
                const moduleSymbol = checker.getSymbolAtLocation(sourceFile);
                if (moduleSymbol === undefined) {
                    return;
                }
                const imported = importedNamesOf(program).get(
                    sourceFile.fileName,
                );
                if (imported?.has(ALL_EXPORTS)) {
                    return;
                }
                for (const exported of checker.getExportsOfModule(
                    moduleSymbol,
                )) {
                    if (imported?.has(exported.name)) {
                        continue;
                    }
                    for (const declaration of exported.declarations ?? []) {
                        if (declaration.getSourceFile() !== sourceFile) {
                            continue;
                        }
                        const reported =
                            ts.getNameOfDeclaration(declaration) ?? declaration;
                        context.report({
                            loc: {
                                start: context.sourceCode.getLocFromIndex(
                                    reported.getStart(),
                                ),
                                end: context.sourceCode.getLocFromIndex(
                                    reported.getEnd(),
                                ),
                            },
                            messageId: "unused",
                            data: { name: exported.name },
                        });
                    }
                }
            },
        };
    },
});

function importedNamesOf(program: ts.Program): ImportedNames {
    const cached = importedNamesByProgram.get(program);
    if (cached !== undefined) {
        return cached;
    }
    const checker = program.getTypeChecker();
    const importedNames = new Map<string, Set<string>>();

    function add(moduleSpecifier: ts.Expression, name: string): void {
        const fileName = checker
            .getSymbolAtLocation(moduleSpecifier)
            ?.valueDeclaration?.getSourceFile().fileName;
        if (fileName === undefined) {
            return;
        }
        let names = importedNames.get(fileName);
        if (names === undefined) {
            names = new Set();
            importedNames.set(fileName, names);
        }
        names.add(name);
    }

    function addSpecifiers(
        moduleSpecifier: ts.Expression,
        specifiers: readonly (ts.ImportSpecifier | ts.ExportSpecifier)[],
    ): void {
        for (const specifier of specifiers) {
            add(
                moduleSpecifier,
                (specifier.propertyName ?? specifier.name).text,
            );
        }
    }

    function visit(node: ts.Node): void {
        if (ts.isImportDeclaration(node)) {
            const clause = node.importClause;
            if (clause?.name !== undefined) {
                add(node.moduleSpecifier, "default");
            }
            const bindings = clause?.namedBindings;
            if (bindings !== undefined && ts.isNamespaceImport(bindings)) {
                add(node.moduleSpecifier, ALL_EXPORTS);
            } else if (bindings !== undefined) {
                addSpecifiers(node.moduleSpecifier, bindings.elements);
            }
        } else if (
            ts.isExportDeclaration(node) &&
            node.moduleSpecifier !== undefined
        ) {
            const clause = node.exportClause;
            if (clause === undefined || ts.isNamespaceExport(clause)) {
                add(node.moduleSpecifier, ALL_EXPORTS);
            } else {
                addSpecifiers(node.moduleSpecifier, clause.elements);
            }
        } else if (ts.isCallExpression(node)) {
            const [argument] = node.arguments;
            if (
                node.expression.kind === ts.SyntaxKind.ImportKeyword &&
                argument !== undefined
            ) {
                add(argument, ALL_EXPORTS);
            }
        }
        ts.forEachChild(node, visit);
    }

    for (const sourceFile of program.getSourceFiles()) {
        if (
            !sourceFile.isDeclarationFile &&
            !program.isSourceFileFromExternalLibrary(sourceFile)
        ) {
            visit(sourceFile);
        }
    }
    importedNamesByProgram.set(program, importedNames);
    return importedNames;
}

export default {
    rules: { "no-unused-exports": noUnusedExports },
} satisfies TSESLint.FlatConfig.Plugin;
