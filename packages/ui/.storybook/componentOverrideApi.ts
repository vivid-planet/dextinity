import ts from "typescript";

import type { SlotDefinition } from "../src/storybook/docs/slotDefinition";
import { metaComponentOf, parseModule } from "./componentFile";

export type ComponentOverrideApi = {
    slots: SlotDefinition[];
    /** The files the override API was read from, to read it again when one of them changes. */
    sourceFiles: string[];
};

const boilerplateSlotDescription = /^(Props|Element) for the `\w+` slot\.$/;

/**
 * Lists the slots of a story file's `meta.component`, read from the `<Component>Slots` and `<Component>SlotProps` types in its file.
 * Returns `undefined` for a story file without `meta.component`.
 */
export function componentOverrideApiOf(storyFilePath: string): ComponentOverrideApi | undefined {
    const component = metaComponentOf(storyFilePath);
    if (component === undefined) {
        return undefined;
    }
    const componentFile = parseModule(component.file);
    return {
        slots: slotsOf(componentFile, component.name),
        sourceFiles: [storyFilePath, component.file],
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
            replaceable: slotsMember !== undefined,
            slotProps: slotPropsKindOf(slotPropsMember),
            description: slotDescriptionOf(slotPropsMember) ?? slotDescriptionOf(slotsMember),
        };
    });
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
    return typeName.endsWith("Props") ? `\`${typeName.slice(0, -"Props".length)}\`` : undefined;
}

function elementTypeNameOf(elementType: ts.TypeNode) {
    if (ts.isTypeQueryNode(elementType)) {
        return `\`${elementType.exprName.getText()}\``;
    }
    if (ts.isLiteralTypeNode(elementType) && ts.isStringLiteral(elementType.literal)) {
        return `\`${elementType.literal.text}\``;
    }
    return undefined;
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
