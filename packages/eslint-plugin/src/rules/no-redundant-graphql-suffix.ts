import { type Rule } from "eslint";
import { type DocumentNode, Kind, parse } from "graphql";

const operationSuffixes = ["Query", "Mutation", "Subscription"];
const fragmentSuffixes = ["Fragment"];

function parseDocument(source: string): DocumentNode | undefined {
    try {
        return parse(source);
    } catch {
        // GraphQL Codegen reports syntax errors.
        return undefined;
    }
}

export default {
    meta: {
        type: "problem",
        docs: {
            description: "Disallow GraphQL operation and fragment names that end with their own kind",
            url: "https://github.com/vivid-planet/dextinity/blob/main/packages/eslint-plugin/docs/rules/no-redundant-graphql-suffix.md",
        },
        schema: [],
    },
    create(context) {
        const { sourceCode } = context;

        return {
            TaggedTemplateExpression(node) {
                if (node.tag.type !== "Identifier" || node.tag.name !== "gql" || !node.quasi.range) {
                    return;
                }

                const [templateStart, templateEnd] = node.quasi.range;
                const documentStart = templateStart + 1;
                let source = sourceCode.text.slice(documentStart, templateEnd - 1);

                for (const expression of node.quasi.expressions) {
                    if (!expression.range) {
                        return;
                    }
                    const start = sourceCode.text.lastIndexOf("${", expression.range[0]) - documentStart;
                    const end = sourceCode.text.indexOf("}", expression.range[1]) + 1 - documentStart;
                    // Spaces of the same length keep the positions in the GraphQL document equal to those in the file.
                    source = source.slice(0, start) + " ".repeat(end - start) + source.slice(end);
                }

                for (const definition of parseDocument(source)?.definitions ?? []) {
                    if (definition.kind !== Kind.OPERATION_DEFINITION && definition.kind !== Kind.FRAGMENT_DEFINITION) {
                        continue;
                    }

                    const { name } = definition;
                    const forbiddenSuffixes = definition.kind === Kind.FRAGMENT_DEFINITION ? fragmentSuffixes : operationSuffixes;
                    const suffix = forbiddenSuffixes.find((forbiddenSuffix) => name?.value.endsWith(forbiddenSuffix));

                    if (name?.loc && suffix) {
                        context.report({
                            loc: {
                                start: sourceCode.getLocFromIndex(documentStart + name.loc.start),
                                end: sourceCode.getLocFromIndex(documentStart + name.loc.end),
                            },
                            message: `Remove the suffix "${suffix}" from "${name.value}". GraphQL Codegen adds the kind to the name of the generated type.`,
                        });
                    }
                }
            },
        };
    },
} as Rule.RuleModule;
