import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import ts from "typescript";

import { metaComponentNameOf, parseStoryFile } from "./storyFile";

/**
 * The name of a story file's `meta.component` and the file that it is imported from.
 */
export function metaComponentOf(storyFilePath: string) {
    const storyFile = parseStoryFile(readFileSync(storyFilePath, "utf-8"), storyFilePath);
    const name = metaComponentNameOf(storyFile);
    if (name === undefined) {
        return undefined;
    }
    const importDeclaration = storyFile.statements.filter(ts.isImportDeclaration).find((statement) => importedNamesOf(statement).includes(name));
    const file = importDeclaration && resolveImport(importDeclaration, storyFilePath);
    return file === undefined ? undefined : { name, file };
}

function importedNamesOf(importDeclaration: ts.ImportDeclaration) {
    const namedBindings = importDeclaration.importClause?.namedBindings;
    return namedBindings && ts.isNamedImports(namedBindings) ? namedBindings.elements.map((element) => element.name.text) : [];
}

export function resolveImport(declaration: ts.ImportDeclaration | ts.ExportDeclaration, fromFile: string) {
    const specifier = declaration.moduleSpecifier;
    if (!specifier || !ts.isStringLiteral(specifier) || !specifier.text.startsWith(".")) {
        return undefined;
    }
    const basePath = path.resolve(path.dirname(fromFile), specifier.text);
    return [basePath, `${basePath}.tsx`, `${basePath}.ts`].find((candidate) => path.extname(candidate) !== "" && existsSync(candidate));
}

export function parseModule(moduleFile: string) {
    return ts.createSourceFile(moduleFile, readFileSync(moduleFile, "utf-8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
}
