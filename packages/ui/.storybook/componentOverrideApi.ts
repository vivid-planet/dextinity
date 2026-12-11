import ts from "typescript";

import type { OwnerStateField, OwnerStateSource } from "../src/storybook/docs/ownerStateField";
import type { SlotDefinition } from "../src/storybook/docs/slotDefinition";
import { docsIdOf, importedFileOf, importedModuleOf, metaComponentOf, parseModule } from "./componentFile";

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
            element: (slotsMember && defaultValueOf(slotsMember)) ?? elementOf(slotPropsMember?.type),
            slotProps: slotPropsKindOf(slotPropsMember),
            description: slotDescriptionOf(slotPropsMember) ?? slotDescriptionOf(slotsMember),
        };
    });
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
 * The element of a slot that `slots` can't replace, in the notation of `@defaultValue`: from `SlotPropsValue<OwnerState, Element>`,
 * or the component whose props a slot takes, such as `Button` for `Partial<ButtonProps>`.
 * A Base UI part, such as `BaseDialog.Backdrop`, gives none: the docs leave out Base UI, and its name tells a reader nothing.
 */
function elementOf(slotPropsType: ts.TypeNode | undefined): string | undefined {
    if (slotPropsType === undefined || !ts.isTypeReferenceNode(slotPropsType)) {
        return undefined;
    }
    const typeName = slotPropsType.typeName.getText();
    const [firstTypeArgument, secondTypeArgument] = slotPropsType.typeArguments ?? [];
    if (typeName === "SlotPropsValue") {
        return secondTypeArgument && elementTypeNameOf(secondTypeArgument);
    }
    if ((typeName === "Partial" || typeName === "Omit") && firstTypeArgument) {
        return elementOf(firstTypeArgument);
    }
    return typeName.endsWith("Props") && !isFromBaseUi(slotPropsType.typeName) ? `\`${typeName.slice(0, -"Props".length)}\`` : undefined;
}

function elementTypeNameOf(elementType: ts.TypeNode) {
    if (ts.isTypeQueryNode(elementType)) {
        return isFromBaseUi(elementType.exprName) ? undefined : `\`${elementType.exprName.getText()}\``;
    }
    if (ts.isLiteralTypeNode(elementType) && ts.isStringLiteral(elementType.literal)) {
        return `\`${elementType.literal.text}\``;
    }
    return undefined;
}

function isFromBaseUi(name: ts.EntityName) {
    const rootName = ts.isQualifiedName(name) ? name.getText().split(".")[0] : name.text;
    return importedModuleOf(name.getSourceFile(), rootName)?.startsWith("@base-ui/") ?? false;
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
