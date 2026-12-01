import { render } from "test-utils";
import { describe, expect, it, vi } from "vitest";

import { createBlockSkeleton } from "../../helpers/createBlockSkeleton";
import type { BlockInterface, ReadOnlyBlockRenderInterface } from "../../types";
import { CellValue } from "../CellValue";
import { TableBlockContextProvider } from "../TableBlockContext";

vi.mock("../../context/useBlockContext", () => ({
    useBlockContext: () => ({}),
}));

describe("CellValue", () => {
    it("renders the cell value through the injected block's ReadOnlyComponent, independent of the editor", () => {
        const editorAgnosticBlock: BlockInterface & ReadOnlyBlockRenderInterface<{ label: string }> = {
            ...createBlockSkeleton(),
            name: "Mock",
            defaultValues: () => ({ label: "" }),
            ReadOnlyComponent: ({ state }) => <span>{state.label}</span>,
        };

        const rendered = render(
            <TableBlockContextProvider RichTextBlock={editorAgnosticBlock}>
                <CellValue value={{ label: "cell content" }} highlighted={false} />
            </TableBlockContextProvider>,
        );

        expect(rendered.getByText("cell content")).toBeTruthy();
    });

    it("renders the preview text and image of a block without a ReadOnlyComponent", () => {
        const blockWithoutReadOnlyComponent: BlockInterface<unknown, { fileName: string; imageUrl: string }> = {
            ...createBlockSkeleton(),
            name: "Mock",
            defaultValues: () => ({ fileName: "", imageUrl: "" }),
            previewContent: (state) => [
                { type: "image", content: { src: state.imageUrl, width: 320, height: 320 } },
                { type: "text", content: state.fileName },
            ],
        };

        const rendered = render(
            <TableBlockContextProvider RichTextBlock={blockWithoutReadOnlyComponent}>
                <CellValue value={{ fileName: "product.jpg", imageUrl: "https://example.com/product.jpg" }} highlighted={false} />
            </TableBlockContextProvider>,
        );

        expect(rendered.getByText("product.jpg")).toBeTruthy();
        expect(rendered.getByRole("presentation").getAttribute("src")).toBe("https://example.com/product.jpg");
    });
});
