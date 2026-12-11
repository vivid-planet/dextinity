import ts from "typescript";

import type { OwnerStateField, OwnerStateSource } from "../src/storybook/docs/ownerStateField";
import type { SlotDefinition, SlotElement } from "../src/storybook/docs/slotDefinition";
import { docsIdOf, importedFileOf, importedModuleOf, importedNameOf, metaComponentOf, parseModule } from "./componentFile";

export type ComponentOverrideApi = {
    slots: SlotDefinition[];
    ownerState: OwnerStateField[];
    /** The files the override API was read from, to read it again when one of them changes. */
    sourceFiles: string[];
};

const boilerplateSlotDescription = /^(Props|Element) for the `\w+` slot\.$/;

/**
 * Lists the slots and the owner state of a story file's `meta.component`, read from the `<Component>Slots`, `<Component>SlotProps`, and
 * `<Component>OwnerState` types in its file.
 * Returns `undefined` for a story file without `meta.component`.
 */
export function componentOverrideApiOf(storyFilePath: string): ComponentOverrideApi | undefined {
    const component = metaComponentOf(storyFilePath);
    if (component === undefined) {
        return undefined;
    }
    const componentFile = parseModule(component.file);
    const ownerState = ownerStateOf(componentFile, component.name);
    return {
        slots: slotsOf(componentFile, component.name),
        ownerState: ownerState.fields,
        sourceFiles: [storyFilePath, component.file, ...ownerState.sourceFiles],
    };
}

function slotsOf(componentFile: ts.SourceFile, componentName: string): SlotDefinition[] {
    const slotPropsMembers = propertiesOf(componentFile, `${componentName}SlotProps`);
    const slotsMembers = propertiesOf(componentFile, `${componentName}Slots`);
    const slotNames = [...new Set([...slotPropsMembers.keys(), ...slotsMembers.keys()])];
    return slotNames.map((name) => {
        const slotPropsMember = slotPropsMembers.get(name);
        const slotsMember = slotsMembers.get(name);
        return {
            name,
            element: elementOfSlot(slotsMember, slotPropsMember),
            slotProps: slotPropsKindOf(slotPropsMember),
            description: slotDescriptionOf(slotPropsMember) ?? slotDescriptionOf(slotsMember),
        };
    });
}

function elementOfSlot(slotsMember: ts.PropertySignature | undefined, slotPropsMember: ts.PropertySignature | undefined) {
    const defaultValue = slotsMember && defaultValueOf(slotsMember);
    return defaultValue ? elementOfDefaultValue(defaultValue, slotsMember.getSourceFile()) : elementOf(slotPropsMember?.type);
}

/**
 * The fields of `<Component>OwnerState`, including those of the owner state types that it combines, such as `FieldOwnerState`, and the
 * files that those come from.
 */
function ownerStateOf(componentFile: ts.SourceFile, componentName: string) {
    const propNames = propNamesOf(componentFile, `${componentName}Props`);
    const fields: OwnerStateField[] = [];
    const sourceFiles: string[] = [];
    const addFieldsOf = (ownerStateType: ts.TypeNode | undefined, from: OwnerStateSource | undefined) => {
        if (ownerStateType === undefined) {
            return;
        }
        if (ts.isTypeLiteralNode(ownerStateType)) {
            for (const member of ownerStateType.members.filter(ts.isPropertySignature)) {
                const name = member.name.getText();
                const propDescription = from === undefined && propNames.has(name) ? `See the \`${name}\` prop.` : undefined;
                fields.push({ name, type: typeTextOf(member.type), description: descriptionOf(member) ?? propDescription, from });
            }
        } else if (ts.isIntersectionTypeNode(ownerStateType)) {
            for (const type of ownerStateType.types) {
                addFieldsOf(type, from);
            }
        } else if (ts.isTypeReferenceNode(ownerStateType)) {
            const typeName = ownerStateType.typeName.getText();
            const sourceFile = ownerStateType.getSourceFile();
            const localType = typeAliasOf(sourceFile, typeName);
            const importedFile = localType === undefined ? importedFileOf(sourceFile, typeName) : undefined;
            if (localType !== undefined) {
                addFieldsOf(localType, from);
            } else if (importedFile !== undefined) {
                sourceFiles.push(importedFile);
                const referencedComponent = typeName.replace(/OwnerState$/, "");
                addFieldsOf(
                    typeAliasOf(parseModule(importedFile), typeName),
                    from ?? { component: referencedComponent, docsId: docsIdOf(importedFile, referencedComponent) },
                );
            }
        }
    };
    addFieldsOf(typeAliasOf(componentFile, `${componentName}OwnerState`), undefined);
    return { fields, sourceFiles };
}

/**
 * The prop names of the props type and of the types in the same file that it extends, combines, or picks from.
 */
function propNamesOf(sourceFile: ts.SourceFile, propsTypeName: string) {
    const propNames = new Set<string>();
    const visitedTypeNames = new Set<string>();
    const visitTypeName = (typeName: string) => {
        if (visitedTypeNames.has(typeName)) {
            return;
        }
        visitedTypeNames.add(typeName);
        for (const statement of sourceFile.statements) {
            if (ts.isInterfaceDeclaration(statement) && statement.name.text === typeName) {
                addMembers(statement.members);
                for (const heritageType of statement.heritageClauses?.flatMap((clause) => [...clause.types]) ?? []) {
                    visitTypeName(heritageType.expression.getText());
                    heritageType.typeArguments?.forEach(visitType);
                }
            } else if (ts.isTypeAliasDeclaration(statement) && statement.name.text === typeName) {
                visitType(statement.type);
            }
        }
    };
    const visitType = (type: ts.TypeNode) => {
        if (ts.isTypeLiteralNode(type)) {
            addMembers(type.members);
        } else if (ts.isUnionTypeNode(type) || ts.isIntersectionTypeNode(type)) {
            type.types.forEach(visitType);
        } else if (ts.isParenthesizedTypeNode(type)) {
            visitType(type.type);
        } else if (ts.isTypeReferenceNode(type)) {
            visitTypeName(type.typeName.getText());
            type.typeArguments?.forEach(visitType);
        }
    };
    const addMembers = (members: ts.NodeArray<ts.TypeElement>) => {
        for (const member of members.filter(ts.isPropertySignature)) {
            propNames.add(member.name.getText());
        }
    };
    visitTypeName(propsTypeName);
    return propNames;
}

/**
 * The type as written, with the values of a type in the same file that only lists values, such as `ButtonVariant`.
 */
function typeTextOf(type: ts.TypeNode | undefined): string {
    if (type === undefined) {
        return "unknown";
    }
    if (ts.isUnionTypeNode(type)) {
        return type.types.map(typeTextOf).join(" | ");
    }
    const aliasedType =
        ts.isTypeReferenceNode(type) && type.typeArguments === undefined ? typeAliasOf(type.getSourceFile(), type.typeName.getText()) : undefined;
    const listsValues = aliasedType !== undefined && (ts.isUnionTypeNode(aliasedType) || ts.isLiteralTypeNode(aliasedType));
    return (listsValues ? aliasedType : type).getText().replace(/\s+/g, " ");
}

function typeAliasOf(sourceFile: ts.SourceFile, name: string) {
    return sourceFile.statements.filter(ts.isTypeAliasDeclaration).find((statement) => statement.name.text === name)?.type;
}

function propertiesOf(sourceFile: ts.SourceFile, typeName: string) {
    const members = sourceFile.statements.flatMap((statement) => {
        if (ts.isInterfaceDeclaration(statement) && statement.name.text === typeName) {
            return [...statement.members];
        }
        if (ts.isTypeAliasDeclaration(statement) && statement.name.text === typeName && ts.isTypeLiteralNode(statement.type)) {
            return [...statement.type.members];
        }
        return [];
    });
    return new Map(
        members
            .filter(ts.isPropertySignature)
            .filter((member) => ts.isIdentifier(member.name))
            .map((member) => [member.name.getText(), member]),
    );
}

function slotDescriptionOf(member: ts.PropertySignature | undefined) {
    const description = member && descriptionOf(member);
    return description === undefined || boilerplateSlotDescription.test(description) ? undefined : description;
}

function descriptionOf(node: ts.Node) {
    const comment = ts.getTextOfJSDocComment(docCommentOf(node)?.comment)?.trim();
    return comment === "" ? undefined : comment;
}

function defaultValueOf(node: ts.Node) {
    const defaultValueTag = docCommentOf(node)?.tags?.find((tag) => tag.tagName.text === "defaultValue");
    return ts.getTextOfJSDocComment(defaultValueTag?.comment)?.trim();
}

function docCommentOf(node: ts.Node) {
    return ts.getJSDocCommentsAndTags(node).filter(ts.isJSDoc).at(-1);
}

/**
 * The element of a slot from the `@defaultValue` of its `<Component>Slots` member, such as `` `span` `` or `` `Spinner` ``.
 */
function elementOfDefaultValue(defaultValue: string, sourceFile: ts.SourceFile): SlotElement {
    const baseUiName = /^base-ui `(\w+)`$/i.exec(defaultValue)?.[1];
    const baseUiModule = baseUiName && baseUiModuleOf(sourceFile, baseUiName);
    if (baseUiName && baseUiModule) {
        return baseUiPartOf(baseUiName, [], baseUiModule);
    }
    const name = /^`(\w+)`$/.exec(defaultValue)?.[1];
    if (name === undefined) {
        return { kind: "text", markdown: defaultValue };
    }
    return /^[a-z]/.test(name) ? { kind: "htmlElement", name } : componentElementOf(name, sourceFile);
}

/**
 * The element of a slot that `slots` can't replace: from `SlotPropsValue<OwnerState, Element>`, from the component whose props a slot
 * takes, such as `Button` for `Partial<ButtonProps>`, or from a type in the same file that names one of those.
 */
function elementOf(type: ts.TypeNode | undefined): SlotElement | undefined {
    if (type === undefined) {
        return undefined;
    }
    if (ts.isLiteralTypeNode(type) && ts.isStringLiteral(type.literal)) {
        return { kind: "htmlElement", name: type.literal.text };
    }
    if (ts.isTypeQueryNode(type)) {
        return entityElementOf(type.exprName);
    }
    if (ts.isIntersectionTypeNode(type)) {
        return type.types.map(elementOf).find((element) => element !== undefined);
    }
    if (!ts.isTypeReferenceNode(type)) {
        return undefined;
    }
    const typeName = type.typeName.getText();
    const typeArguments = type.typeArguments ?? [];
    if (typeName === "SlotPropsValue") {
        return elementOf(typeArguments[1]);
    }
    if (["Partial", "Omit", "ForwardRefExoticComponent"].includes(typeName)) {
        return elementOf(typeArguments[0]);
    }
    if (typeName.endsWith("Props")) {
        return entityElementOf(type.typeName, "Props");
    }
    const localType = typeAliasOf(type.getSourceFile(), typeName);
    return localType && elementOf(localType);
}

/**
 * The component or Base UI part that a name refers to, such as `IconButton`, `BaseDialog.Backdrop`, or `RadioGroup.Props` with the
 * suffix `Props`.
 */
function entityElementOf(entityName: ts.EntityName, suffix = ""): SlotElement | undefined {
    const sourceFile = entityName.getSourceFile();
    const [localName, ...memberNames] = entityName.getText().split(".");
    const importedModule = importedModuleOf(sourceFile, localName);
    if (importedModule?.startsWith("@base-ui/")) {
        const partNames = suffix && memberNames.at(-1) === suffix ? memberNames.slice(0, -1) : memberNames;
        return baseUiPartOf(importedNameOf(sourceFile, localName) ?? localName, partNames, importedModule);
    }
    const componentName = suffix && localName.endsWith(suffix) ? localName.slice(0, -suffix.length) : localName;
    return memberNames.length === 0 && /^[A-Z]/.test(componentName) ? componentElementOf(componentName, sourceFile, localName) : undefined;
}

/**
 * The Base UI module that a module imports a Base UI component from, by the component's name in Base UI, such as `Input`.
 */
function baseUiModuleOf(sourceFile: ts.SourceFile, baseUiName: string) {
    return sourceFile.statements
        .filter(ts.isImportDeclaration)
        .map((statement) => statement.moduleSpecifier)
        .filter(ts.isStringLiteral)
        .map((specifier) => specifier.text)
        .find((module) => module.startsWith("@base-ui/") && importedNamesFrom(sourceFile, module).includes(baseUiName));
}

function importedNamesFrom(sourceFile: ts.SourceFile, module: string) {
    return sourceFile.statements
        .filter(ts.isImportDeclaration)
        .filter((statement) => ts.isStringLiteral(statement.moduleSpecifier) && statement.moduleSpecifier.text === module)
        .flatMap((statement) => {
            const namedBindings = statement.importClause?.namedBindings;
            return namedBindings && ts.isNamedImports(namedBindings) ? namedBindings.elements.map((element) => (element.propertyName ?? element.name).getText()) : [];
        });
}

function componentElementOf(componentName: string, sourceFile: ts.SourceFile, importedName = componentName): SlotElement {
    const componentFile = importedFileOf(sourceFile, importedName);
    return { kind: "component", name: componentName, docsId: componentFile && docsIdOf(componentFile, componentName) };
}

const baseUiPagesByModule = new Map([["radio", "radio-group"]]);

/**
 * A Base UI part with the link to its section on Base UI's docs page, such as `Dialog.Backdrop` from `@base-ui/react/dialog`.
 */
function baseUiPartOf(importedName: string, partNames: string[], importedModule: string): SlotElement {
    const module = importedModule.split("/").at(-1) ?? "";
    const page = baseUiPagesByModule.get(module) ?? module;
    const partAnchor = partNames.length > 0 ? `#${partNames.join("").toLowerCase()}` : "";
    return {
        kind: "baseUiPart",
        name: [importedName, ...partNames].join("."),
        docsUrl: `https://base-ui.com/react/components/${page}${partAnchor}`,
    };
}

function slotPropsKindOf(slotPropsMember: ts.PropertySignature | undefined): SlotDefinition["slotProps"] {
    const slotPropsType = slotPropsMember?.type;
    if (slotPropsType === undefined) {
        return "none";
    }
    const isSlotPropsValue = ts.isTypeReferenceNode(slotPropsType) && slotPropsType.typeName.getText() === "SlotPropsValue";
    const isUnionWithFunction =
        ts.isUnionTypeNode(slotPropsType) &&
        slotPropsType.types.some((type) => ts.isFunctionTypeNode(type) || (ts.isParenthesizedTypeNode(type) && ts.isFunctionTypeNode(type.type)));
    return isSlotPropsValue || isUnionWithFunction ? "objectOrFunction" : "object";
}
