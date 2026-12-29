import { RuleTester } from "eslint";

import { noRedundantGraphqlSuffix } from "./no-redundant-graphql-suffix.js";

const ruleTester = new RuleTester();

function error(name: string, suffix: string, position: { line: number; column: number }) {
    return {
        message: `Remove the suffix "${suffix}" from "${name}". GraphQL Codegen adds the kind to the name of the generated type.`,
        ...position,
        endLine: position.line,
        endColumn: position.column + name.length,
    };
}

ruleTester.run("can't end GraphQL operation and fragment names with their kind", noRedundantGraphqlSuffix, {
    valid: [
        { code: "gql`query Products { products { id } }`;" },
        { code: "gql`mutation SaveProduct { saveProduct { id } }`;" },
        { code: "gql`subscription ProductChanged { productChanged { id } }`;" },
        { code: "gql`fragment ProductForm on Product { id }`;" },
        { code: "gql`{ products { id } }`;" },
        { code: "gql`query FragmentList { fragments { id } }`;" },
        { code: "gql`query Products { productsQuery { id } }`;" },
        { code: "gql`query Products { fragment ProductFragment: name }`;" },
        { code: "gql`# query ProductsQuery\nquery Products { products { id } }`;" },
        { code: 'gql`query Products { products(search: "query ProductsQuery") { id } }`;' },
        { code: "gql`query Products { ${fields} }`;" },
        { code: "gql`query Products($operations: [Operation!] = [query, ProductsQuery]) { products { id } }`;" },
        { code: "sql`query ProductsQuery { products { id } }`;" },
        { code: "const text = `query ProductsQuery { products { id } }`;" },
    ],
    invalid: [
        { code: "gql`query ProductsQuery { products { id } }`;", errors: [error("ProductsQuery", "Query", { line: 1, column: 11 })] },
        { code: "gql`mutation SaveMutation { save { id } }`;", errors: [error("SaveMutation", "Mutation", { line: 1, column: 14 })] },
        {
            code: "gql`subscription ChangedSubscription { changed { id } }`;",
            errors: [error("ChangedSubscription", "Subscription", { line: 1, column: 18 })],
        },
        { code: "gql`fragment ProductFragment on Product { id }`;", errors: [error("ProductFragment", "Fragment", { line: 1, column: 14 })] },
        {
            code: `
gql\`
    \${productFragment}
    query ProductsQuery { products { ...Product } }
    \${getFragment({ name: "category" })}
    fragment CategoryFragment on Category { id }
\`;`,
            errors: [error("ProductsQuery", "Query", { line: 4, column: 11 }), error("CategoryFragment", "Fragment", { line: 6, column: 14 })],
        },
        {
            code: "gql`query ProductsQuery { ${fields} }`;",
            errors: [error("ProductsQuery", "Query", { line: 1, column: 11 })],
        },
        {
            code: 'gql`query Products { products(search: "\\`") { id } } fragment ProductFragment on Product { id }`;',
            errors: [error("ProductFragment", "Fragment", { line: 1, column: 63 })],
        },
        {
            code: "gql`\r\n    ${fragment}\r\n    query ProductsQuery { products { id } }\r\n`;",
            errors: [error("ProductsQuery", "Query", { line: 3, column: 11 })],
        },
    ],
});
