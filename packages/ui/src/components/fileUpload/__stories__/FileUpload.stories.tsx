import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { type FieldStoryArgs, groupFieldArgTypes, splitFieldArgs, StoryField } from "../../../storybook/fieldStoryArgs";
import { interiorImage, landscapeImage } from "../../../storybook/sampleImages";
import { useControlledArg } from "../../../storybook/storyArgs";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { FileUpload, type FileUploadContext, type FileUploadFile, type FileUploadProps } from "../FileUpload";
import styles from "./FileUpload.stories.module.scss";

/** Simulates an upload: progress in five steps; a file whose name contains "fail" fails on the first attempt. */
const failedOnce = new Set<string>();
function simulateUpload(file: File, { onProgress, signal }: FileUploadContext): Promise<FileUploadFile> {
    return new Promise((resolve, reject) => {
        let progress = 0;
        const timer = setInterval(() => {
            progress += 0.2;
            onProgress(Math.min(progress, 1));
            if (file.name.includes("fail") && !failedOnce.has(file.name) && progress >= 0.6) {
                clearInterval(timer);
                failedOnce.add(file.name);
                reject(new Error("Connection lost"));
            } else if (progress >= 1) {
                clearInterval(timer);
                resolve({ id: `${file.name}-${Date.now()}`, name: file.name, size: file.size, url: "#" });
            }
        }, 250);
        signal.addEventListener("abort", () => clearInterval(timer));
    });
}

type FileUploadStoryArgs = FileUploadProps & FieldStoryArgs;

/**
 * Binds the value to its story arg, so the Controls panel drives it and a change on the canvas updates the arg. The `Field` around it,
 * with `layout="group"`, adds the label, info, and validation message.
 */
function ControlledFileUpload({ storyId, ...args }: FileUploadStoryArgs & { storyId: string }) {
    const { field, control } = splitFieldArgs(args, ["description"]);
    const [value, setValue] = useControlledArg(control, "value", { id: storyId });
    return (
        <StoryField field={field} layout="group">
            <FileUpload
                {...control}
                value={value}
                onChange={(next) => {
                    setValue(next);
                    control.onChange(next);
                }}
            />
        </StoryField>
    );
}

function createFile(name: string, type: string, size = 120_000) {
    const file = new File(["x"], name, { type });
    Object.defineProperty(file, "size", { value: size });
    return file;
}

function fileInput(canvasElement: HTMLElement) {
    const input = canvasElement.querySelector<HTMLInputElement>("input[type=file]");
    if (input == null) {
        throw new Error("missing file input");
    }
    return input;
}

const meta = {
    component: FileUpload,
    title: "Building blocks/Media & upload/FileUpload",
    decorators: [
        themeDecorator,
        (Story) => (
            <div className={styles.container}>
                <Story />
            </div>
        ),
    ],
    args: {
        label: "Attachment",
        value: [],
        onChange: fn(),
        onUpload: simulateUpload,
        onUploadingChange: fn(),
        description: "PDF or image up to 5 MB",
        accept: "application/pdf,image/*",
        maxSize: 5_000_000,
    },
    argTypes: {
        ...groupFieldArgTypes,
        description: { control: "text" },
        multiple: { control: "boolean" },
        disabled: { control: "boolean" },
        readOnly: { control: "boolean" },
        value: { control: false },
        onUpload: { control: false },
        getErrorMessage: { control: false },
        formatSize: { control: false },
        labels: { control: false },
        className: { control: false },
    },
    render: (args, context) => <ControlledFileUpload {...args} storyId={context.id} />,
} satisfies Meta<FileUploadStoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * One file: the drop area makes way for it until it is removed.
 *
 * **Rules**
 * - Say what can be uploaded in `description`.
 * - Let a failed upload be tried again instead of making the user choose the file again.
 */
export const Default: Story = {
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(fileInput(canvasElement).multiple).toBe(false);
        canvas.getByRole("button", { name: "choose files" }).focus();
        await userEvent.upload(fileInput(canvasElement), createFile("contract.pdf", "application/pdf"));
        await expect(await canvas.findByRole("progressbar", { name: "contract.pdf" })).toBeVisible();
        await expect(canvas.getByRole("button", { name: "Cancel upload" })).toHaveFocus();
        await waitFor(() => expect(canvas.getByRole("link", { name: "contract.pdf" })).toBeVisible(), { timeout: 3000 });
        await expect(canvas.getByRole("button", { name: "Remove" })).toHaveFocus();
        await expect(args.onChange).toHaveBeenLastCalledWith([expect.objectContaining({ name: "contract.pdf", size: 120_000 })]);
        await expect(args.onUploadingChange).toHaveBeenLastCalledWith(false);
        await expect(canvas.queryByRole("button", { name: "choose files" })).toBeNull();

        await userEvent.click(canvas.getByRole("button", { name: "Remove" }));
        await expect(args.onChange).toHaveBeenLastCalledWith([]);
        await expect(canvas.getByRole("button", { name: "choose files" })).toHaveFocus();
    },
};

/**
 * Several files upload side by side; each one is added once it is done.
 */
export const Multiple: Story = {
    args: { multiple: true, label: "Documents" },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(fileInput(canvasElement).multiple).toBe(true);
        await userEvent.upload(fileInput(canvasElement), [createFile("offer.pdf", "application/pdf"), createFile("terms.pdf", "application/pdf")]);
        await waitFor(() => expect(canvas.getAllByRole("link")).toHaveLength(2), { timeout: 3000 });
        await expect(args.onChange).toHaveBeenLastCalledWith([
            expect.objectContaining({ name: "offer.pdf" }),
            expect.objectContaining({ name: "terms.pdf" }),
        ]);
    },
};

/**
 * Files that don't match `accept` or exceed `maxSize` are listed with the reason; a failed upload can be tried again.
 */
export const Errors: Story = {
    args: { multiple: true, label: "Documents" },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.upload(fileInput(canvasElement), createFile("huge.pdf", "application/pdf", 9_000_000), { applyAccept: false });
        await expect(await canvas.findByRole("alert")).toHaveTextContent("This file is too large.");

        await userEvent.upload(fileInput(canvasElement), createFile("upload-fail.pdf", "application/pdf"));
        await expect(await canvas.findByText("The upload failed.", {}, { timeout: 3000 })).toBeVisible();
        await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
        await waitFor(() => expect(canvas.getByRole("link", { name: "upload-fail.pdf" })).toBeVisible(), { timeout: 3000 });

        await userEvent.click(canvas.getByRole("button", { name: "Dismiss" }));
        await expect(canvas.queryByText("This file is too large.")).toBeNull();
    },
};

/**
 * Uploaded files with previews, at most three.
 */
export const MaxFiles: Story = {
    args: {
        multiple: true,
        maxFiles: 3,
        label: "Gallery images",
        description: "Up to 3 images",
        accept: "image/*",
        value: [
            { id: "1", name: "team-offsite.jpg", size: 2_400_000, url: "#", thumbnailUrl: landscapeImage },
            { id: "2", name: "office-vienna.jpg", size: 1_850_000, url: "#", thumbnailUrl: interiorImage },
        ],
    },
};

/**
 * A required upload shows the field's validation message below the files.
 */
export const ValidationError: Story = {
    args: { required: true, state: "error", validationMessage: "Attach the signed contract." },
};

/**
 * Shows the files without the drop area and remove buttons.
 */
export const ReadOnly: Story = {
    args: { readOnly: true, value: [{ id: "1", name: "contract-signed.pdf", size: 312_000, url: "#" }] },
};

/**
 * Prevents uploading and removing files.
 */
export const Disabled: Story = {
    args: { disabled: true },
};
