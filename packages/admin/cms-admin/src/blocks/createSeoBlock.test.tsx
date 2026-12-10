import { MockedProvider } from "@apollo/client/testing/react";
import type { Dispatch, SetStateAction } from "react";
import { MemoryRouter } from "react-router";
import { act, cleanup, fireEvent, render, screen, within } from "test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DextinityConfigProvider } from "../config/DextinityConfigContext";
import { createSeoBlock } from "./createSeoBlock";
import { createBlockSkeleton } from "./helpers/createBlockSkeleton";
import type { BlockInterface } from "./types";

interface ImageBlockState {
    altText?: string;
}

const ImageBlock: BlockInterface<ImageBlockState, ImageBlockState, ImageBlockState> = {
    ...createBlockSkeleton(),
    name: "Image",
    displayName: "Image",
    defaultValues: () => ({ altText: undefined }),
    extractTextContents: (state) => (state.altText ? [state.altText] : []),
};

const SeoBlock = createSeoBlock({ image: ImageBlock });

type SeoBlockState = ReturnType<typeof SeoBlock.defaultValues>;

describe("createSeoBlock", () => {
    it("should extract the text contents of the SEO fields and the open graph image", () => {
        const state = {
            ...SeoBlock.defaultValues(),
            htmlTitle: "HTML Title",
            metaDescription: "Meta Description",
            openGraphTitle: "Open Graph Title",
            openGraphDescription: "Open Graph Description",
            openGraphImage: { visible: true, block: { altText: "Open Graph Image Alt Text" } },
        };

        expect(SeoBlock.extractTextContents?.(state, { includeInvisibleContent: false })).toEqual([
            "HTML Title",
            "Meta Description",
            "Open Graph Title",
            "Open Graph Description",
            "Open Graph Image Alt Text",
        ]);
    });

    it("should not extract text contents for empty SEO fields", () => {
        expect(SeoBlock.extractTextContents?.(SeoBlock.defaultValues(), { includeInvisibleContent: false })).toEqual([]);
    });

    describe("AdminComponent", () => {
        afterEach(() => {
            cleanup();
            vi.useRealTimers();
        });

        it("should save the removal of the last alternative link", () => {
            vi.useFakeTimers();
            const state: SeoBlockState = { ...SeoBlock.defaultValues(), alternativeLinks: [{ code: "en", url: "https://www.example.com" }] };
            const updateState = vi.fn<Dispatch<SetStateAction<SeoBlockState>>>();

            render(
                <MockedProvider>
                    <DextinityConfigProvider apiUrl="" graphQLApiUrl="" adminUrl="">
                        <MemoryRouter>
                            <SeoBlock.AdminComponent state={state} updateState={updateState} />
                        </MemoryRouter>
                    </DextinityConfigProvider>
                </MockedProvider>,
            );

            const alternativeLinkRow = screen.getByDisplayValue("en").closest<HTMLElement>(".MuiGrid-container");
            if (!alternativeLinkRow) {
                throw new Error("Alternative link row not found");
            }

            const rowButtons = within(alternativeLinkRow).getAllByRole("button");
            const deleteButton = rowButtons[rowButtons.length - 1];

            act(() => {
                fireEvent.click(deleteButton);
            });
            act(() => {
                vi.runAllTimers();
            });

            expect(updateState).toHaveBeenCalledTimes(1);
            const [setState] = updateState.mock.lastCall ?? [];
            expect(typeof setState === "function" && setState(state).alternativeLinks).toEqual([]);
        });
    });
});
