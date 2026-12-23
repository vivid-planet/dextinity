declare module "@tiptap/core" {
    interface Commands<ReturnType> {
        inlineStyle: {
            setInlineStyle: (attrs: { type: string }) => ReturnType;
            unsetInlineStyle: () => ReturnType;
        };
        richTextEditorLink: {
            setLinkData: (attrs: { data: any }) => ReturnType;
            unsetLinkData: () => ReturnType;
        };
        nonBreakingSpace: {
            insertNonBreakingSpace: () => ReturnType;
        };
        placeholder: {
            insertPlaceholder: (name: string) => ReturnType;
        };
        softHyphen: {
            insertSoftHyphen: () => ReturnType;
        };
    }
}

export {};
