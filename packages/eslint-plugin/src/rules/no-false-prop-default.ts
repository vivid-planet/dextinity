import { type Rule } from "eslint";

const message = "Don't default a boolean prop to `false`: an omitted prop is already falsy. Remove the default.";

const componentWrapperNames = new Set(["forwardRef", "memo"]);

type SyntaxNode = {
    type: string;
    parent?: SyntaxNode;
    id?: SyntaxNode | null;
    name?: unknown;
    value?: unknown;
    params?: SyntaxNode[];
    callee?: SyntaxNode;
    property?: SyntaxNode;
    properties?: SyntaxNode[];
    right?: SyntaxNode;
};

function isComponentName(name: unknown) {
    return typeof name === "string" && /^[A-Z]/.test(name);
}

function getCalleeName(callee: SyntaxNode | undefined): unknown {
    if (callee?.type === "Identifier") {
        return callee.name;
    }
    if (callee?.type === "MemberExpression" && callee.property?.type === "Identifier") {
        return callee.property.name;
    }
    return undefined;
}

function isComponent(node: SyntaxNode) {
    if (isComponentName(node.id?.name)) {
        return true;
    }
    if (node.parent?.type === "VariableDeclarator") {
        return isComponentName(node.parent.id?.name);
    }
    if (node.parent?.type === "CallExpression") {
        const calleeName = getCalleeName(node.parent.callee);
        return typeof calleeName === "string" && componentWrapperNames.has(calleeName);
    }
    return false;
}

export const noFalsePropDefault = {
    meta: {
        type: "suggestion",
        docs: {
            description: "Disallow defaulting a destructured prop of a component to `false`",
            url: "https://github.com/vivid-planet/dextinity/blob/main/packages/eslint-plugin/docs/rules/no-false-prop-default.md",
        },
        schema: [],
    },
    create(context) {
        const checkComponent = (node: SyntaxNode) => {
            const props = node.params?.[0];
            if (props?.type !== "ObjectPattern" || !isComponent(node)) {
                return;
            }
            for (const property of props.properties ?? []) {
                const value = property.value as SyntaxNode | undefined;
                if (
                    property.type === "Property" &&
                    value?.type === "AssignmentPattern" &&
                    value.right?.type === "Literal" &&
                    value.right.value === false
                ) {
                    context.report({ node: value as unknown as Rule.Node, message });
                }
            }
        };
        return {
            FunctionDeclaration: (node) => checkComponent(node as unknown as SyntaxNode),
            FunctionExpression: (node) => checkComponent(node as unknown as SyntaxNode),
            ArrowFunctionExpression: (node) => checkComponent(node as unknown as SyntaxNode),
        };
    },
} as Rule.RuleModule;
