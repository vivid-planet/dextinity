import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Input } from "../../input/Input";
import { TableInlineEdit, type TableInlineEditProps } from "../TableInlineEdit";

afterEach(cleanup);

function TitleInlineEdit(props: Partial<TableInlineEditProps<string>>) {
    const [draft, setDraft] = useState("Senior UX Designer");
    const [editing, setEditing] = useState(false);
    return (
        <TableInlineEdit
            value="Senior UX Designer"
            draft={draft}
            onDraftChange={setDraft}
            editing={editing}
            onEditingChange={setEditing}
            label="Title"
            renderEditor={({ onChange, ...editorProps }) => <Input {...editorProps} onChange={(event) => onChange(event.target.value)} />}
            onSave={vi.fn()}
            {...props}
        >
            Senior UX Designer
        </TableInlineEdit>
    );
}

describe("TableInlineEdit", () => {
    it("renders the contract classes", () => {
        const { container } = render(<TitleInlineEdit slotProps={{ editIcon: { name: "edit", id: "editIcon" } }} />);

        expect(container.firstElementChild).toHaveClass("dextinityTableInlineEdit");
        expect(screen.getByRole("button")).toHaveClass("dextinityTableInlineEdit__trigger");
        expect(screen.getByText("Senior UX Designer")).toHaveClass("dextinityTableInlineEdit__value");
        expect(document.getElementById("editIcon")).toHaveClass("dextinityTableInlineEdit__editIcon");

        fireEvent.click(screen.getByRole("button"));

        expect(container.querySelector(".dextinityField")).toHaveClass("dextinityTableInlineEdit__field");
    });

    it("emits data-editing, data-pending, and data-error only while they apply", async () => {
        let rejectSave = () => {};
        const onSave = () => new Promise<void>((_resolve, reject) => (rejectSave = () => reject(new Error("Network error"))));
        const { container } = render(<TitleInlineEdit onSave={onSave} />);
        const root = container.firstElementChild;
        expect(root).not.toHaveAttribute("data-editing");

        fireEvent.click(screen.getByRole("button"));
        expect(root).toHaveAttribute("data-editing", "");
        expect(root).not.toHaveAttribute("data-pending");

        const input = screen.getByRole("textbox", { name: "Title" });
        fireEvent.change(input, { target: { value: "Lead UX Designer" } });
        fireEvent.keyDown(input, { key: "Enter" });
        expect(root).toHaveAttribute("data-pending", "");
        expect(root).not.toHaveAttribute("data-error");

        rejectSave();
        await vi.waitFor(() => expect(root).toHaveAttribute("data-error", ""));
        expect(root).not.toHaveAttribute("data-pending");
    });

    it("emits data-disabled and renders no button when disabled", () => {
        const { container } = render(<TitleInlineEdit disabled />);

        expect(container.firstElementChild).toHaveAttribute("data-disabled", "");
        expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });
});
