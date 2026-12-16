export const childrenRule = {
    files: ["**/*.{ts,tsx}"],
    rules: {
        "no-restricted-syntax": [
            "error",
            {
                selector:
                    "TSPropertySignature[key.name='children']:has(TSTypeReference[typeName.name='ReactNode'], TSTypeReference[typeName.right.name='ReactNode'])",
                message: "Type children with PropsWithChildren instead of declaring a children field.",
            },
        ],
    },
};
