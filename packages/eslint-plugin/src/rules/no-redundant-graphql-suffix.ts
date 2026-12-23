import { type Rule } from "eslint";
import { Lexer, Source, type Token, TokenKind } from "graphql";

const operationSuffixes = ["Query", "Mutation", "Subscription"];

const forbiddenSuffixes = new Map([
    ["query", operationSuffixes],
    ["mutation", operationSuffixes],
    ["subscription", operationSuffixes],
    ["fragment", ["Fragment"]],
]);

function tokenize(source: string): Token[] {
    const lexer = new Lexer(new Source(source));
    const tokens: Token[] = [];
    try {
        while (lexer.advance().kind !== TokenKind.EOF) {
            tokens.push(lexer.token);
        }
    } catch {
        // GraphQL Codegen reports syntax errors.
    }
    return tokens;
}

function findRedundantSuffixes(source: string): Array<{ name: Token; suffix: string }> {
    const redundantSuffixes: Array<{ name: Token; suffix: string }> = [];
    let depth = 0;
    let previous: Token | undefined;

    // Reads tokens instead of parsing the document, because a document with interpolations is often incomplete.
    for (const token of tokenize(source)) {
        if (token.kind === TokenKind.BRACE_L || token.kind === TokenKind.PAREN_L) {
            depth++;
        } else if (token.kind === TokenKind.BRACE_R || token.kind === TokenKind.PAREN_R) {
            depth--;
        } else if (depth === 0 && token.kind === TokenKind.NAME && previous?.kind === TokenKind.NAME) {
            const suffix = forbiddenSuffixes.get(previous.value)?.find((forbiddenSuffix) => token.value.endsWith(forbiddenSuffix));
            if (suffix) {
                redundantSuffixes.push({ name: token, suffix });
            }
        }
        previous = token;
    }

    return redundantSuffixes;
}

export const noRedundantGraphqlSuffix: Rule.RuleModule = {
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

                // Spaces of the same length keep the positions in the GraphQL document equal to those in the file.
                for (const expression of node.quasi.expressions) {
                    if (!expression.range) {
                        return;
                    }
                    const start = sourceCode.text.lastIndexOf("${", expression.range[0]) - documentStart;
                    const end = sourceCode.text.indexOf("}", expression.range[1]) + 1 - documentStart;
                    source = source.slice(0, start) + " ".repeat(end - start) + source.slice(end);
                }
                source = source.replace(/\\[`$]/g, "  ");

                for (const { name, suffix } of findRedundantSuffixes(source)) {
                    context.report({
                        loc: {
                            start: sourceCode.getLocFromIndex(documentStart + name.start),
                            end: sourceCode.getLocFromIndex(documentStart + name.end),
                        },
                        message: `Remove the suffix "${suffix}" from "${name.value}". GraphQL Codegen adds the kind to the name of the generated type.`,
                    });
                }
            },
        };
    },
};
