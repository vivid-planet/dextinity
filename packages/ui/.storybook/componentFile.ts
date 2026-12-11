import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { sanitize } from "storybook/internal/csf";
import ts from "typescript";

import { findProperty, metaComponentNameOf, metaObjectOf, parseStoryFile } from "./storyFile";

/**
 * The name of a story file's `meta.component` and the file that it is imported from.
 */
export function metaComponentOf(storyFilePath: string) {
    const storyFile = parseStoryFile(readFileSync(storyFilePath, "utf-8"), storyFilePath);
    const name = metaComponentNameOf(storyFile);
    if (name === undefined) {
        return undefined;
    }
    const file = importedFileOf(storyFile, name);
    return file === undefined ? undefined : { name, file };
}

function importedNamesOf(importDeclaration: ts.ImportDeclaration) {
    const namedBindings = importDeclaration.importClause?.namedBindings;
    return namedBindings && ts.isNamedImports(namedBindings) ? namedBindings.elements.map((element) => element.name.text) : [];
}

/**
 * The file that a module imports a name from, when it imports it from a relative path.
 */
export function importedFileOf(sourceFile: ts.SourceFile, name: string) {
    const importDeclaration = importDeclarationOf(sourceFile, name);
    return importDeclaration && resolveImport(importDeclaration, sourceFile.fileName);
}

/**
 * The module that a module imports a name from, as written in the import.
 */
export function importedModuleOf(sourceFile: ts.SourceFile, name: string) {
    const specifier = importDeclarationOf(sourceFile, name)?.moduleSpecifier;
    return specifier && ts.isStringLiteral(specifier) ? specifier.text : undefined;
}

/**
 * The name that a module imports under a local name, such as `Dialog` for `import { Dialog as BaseDialog }`.
 */
export function importedNameOf(sourceFile: ts.SourceFile, localName: string) {
    const namedBindings = importDeclarationOf(sourceFile, localName)?.importClause?.namedBindings;
    const element = namedBindings && ts.isNamedImports(namedBindings) ? namedBindings.elements.find((e) => e.name.text === localName) : undefined;
    return element && (element.propertyName ?? element.name).getText();
}

function importDeclarationOf(sourceFile: ts.SourceFile, name: string) {
    return sourceFile.statements.filter(ts.isImportDeclaration).find((statement) => importedNamesOf(statement).includes(name));
}

export function resolveImport(declaration: ts.ImportDeclaration | ts.ExportDeclaration, fromFile: string) {
    const specifier = declaration.moduleSpecifier;
    if (!specifier || !ts.isStringLiteral(specifier) || !specifier.text.startsWith(".")) {
        return undefined;
    }
    const basePath = path.resolve(path.dirname(fromFile), specifier.text);
    return [basePath, `${basePath}.tsx`, `${basePath}.ts`].find((candidate) => path.extname(candidate) !== "" && existsSync(candidate));
}

/**
 * The id of the docs entry of the component that a story file in the `__stories__` folder next to the component's file documents.
 */
export function docsIdOf(componentFile: string, componentName: string) {
    const storiesDirectory = path.join(path.dirname(componentFile), "__stories__");
    if (!existsSync(storiesDirectory)) {
        return undefined;
    }
    const titles = readdirSync(storiesDirectory)
        .filter((fileName) => fileName.endsWith(".stories.tsx") && !fileName.endsWith(".dev.stories.tsx"))
        .map((fileName) => parseStoryFile(readFileSync(path.join(storiesDirectory, fileName), "utf-8"), fileName))
        .filter((storyFile) => metaComponentNameOf(storyFile) === componentName)
        .map(metaTitleOf);
    const title = titles.find((candidate) => candidate !== undefined);
    return title && sanitize(title);
}

function metaTitleOf(storyFile: ts.SourceFile) {
    const meta = metaObjectOf(storyFile);
    const titleProperty = meta && findProperty(meta, "title");
    return titleProperty && ts.isPropertyAssignment(titleProperty) && ts.isStringLiteral(titleProperty.initializer)
        ? titleProperty.initializer.text
        : undefined;
}

export function parseModule(moduleFile: string) {
    return ts.createSourceFile(moduleFile, readFileSync(moduleFile, "utf-8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
}
