import { TextField } from "@dextinity/admin";
import { FileData } from "@dextinity/admin-icons";
import { type BlockInterface, BlocksFinalForm, createBlockSkeleton, type LinkBlockInterface } from "@dextinity/cms-admin";
import type { NewsLinkBlockData, NewsLinkBlockInput } from "@src/blocks.generated";
import { FormattedMessage } from "react-intl";

type State = NewsLinkBlockData;

const NewsLinkBlock: BlockInterface<NewsLinkBlockData, State, NewsLinkBlockInput> & LinkBlockInterface<State> = {
    ...createBlockSkeleton(),

    name: "NewsLink",

    displayName: "News",

    defaultValues: () => ({ id: null, news: null }),

    AdminComponent: ({ state, updateState }) => {
        return (
            <BlocksFinalForm onSubmit={updateState} initialValues={state}>
                <TextField
                    name="id"
                    label={<FormattedMessage id="blocks.newsLink.id.label" defaultMessage="ID" />}
                    fullWidth
                    disableContentTranslation
                />
            </BlocksFinalForm>
        );
    },

    previewContent: (state) => [...(state.id ? [{ type: "text" as const, content: state.id }] : [])],
    icon: (state) => <FileData color="primary" />,
    extractTextContents: () => [],
};

export { NewsLinkBlock };
