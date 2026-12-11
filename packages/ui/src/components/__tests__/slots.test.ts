// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import ts from "typescript";
import { expect, it } from "vitest";

const componentsDirectory = join(import.meta.dirname, "..");

function membersOf(declaration: ts.InterfaceDeclaration | ts.TypeAliasDeclaration) {
    if (ts.isInterfaceDeclaration(declaration)) {
        return declaration.members.filter(ts.isPropertySignature);
    }
    return ts.isTypeLiteralNode(declaration.type) ? declaration.type.members.filter(ts.isPropertySignature) : [];
}

function slotProblemsOf(file: string) {
    const sourceFile = ts.createSourceFile(file, readFileSync(file, "utf-8"), ts.ScriptTarget.Latest, true);
    const declarations = sourceFile.statements.filter((statement) => ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement));
    const problems: string[] = [];
    for (const slotPropsDeclaration of declarations) {
        const componentName = /^(\w+)SlotProps$/.exec(slotPropsDeclaration.name.text)?.[1];
        if (componentName === undefined) {
            continue;
        }
        const slotsDeclaration = declarations.find((declaration) => declaration.name.text === `${componentName}Slots`);
        const slotsMembers = slotsDeclaration ? membersOf(slotsDeclaration) : [];
        for (const slotProps of membersOf(slotPropsDeclaration)) {
            const slotName = slotProps.name.getText();
            const slot = slotName === "root" ? slotProps : slotsMembers.find((member) => member.name.getText() === slotName);
            if (slot === undefined) {
                problems.push(`${componentName}: \`${slotName}\` has no \`slots\` entry`);
            } else if (!ts.getJSDocTags(slot).some((tag) => tag.tagName.text === "defaultValue")) {
                problems.push(`${componentName}: \`${slotName}\` has no \`@defaultValue\``);
            }
        }
    }
    return problems;
}

it("gives every slot a `slots` entry with a `@defaultValue`, and the root a `@defaultValue` in `slotProps`", () => {
    const componentFiles = readdirSync(componentsDirectory, { recursive: true, encoding: "utf-8" })
        .filter((file) => file.endsWith(".tsx") && !file.includes("__"))
        .map((file) => join(componentsDirectory, file));

    expect(componentFiles.flatMap(slotProblemsOf)).toEqual([]);
});
