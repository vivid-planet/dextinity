import { createForm, type FormApi } from "final-form";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { BlockContext } from "../blocks/context/BlockContext";
import type { BlockInterface } from "../blocks/types";
import { DamImageBlock } from "../dam/blocks/DamImageBlock";
import type { AiModeTool } from "./AiModeToolsets";
import { type AiModeFormField, createFormTools } from "./formTools";
import { createTestBlocks, teaserItem, textItem } from "./testBlocks";
import { createTestToolHelpers } from "./testToolHelpers";

const fields: AiModeFormField[] = [
    { name: "title", label: "Title", type: "text" },
    { name: "date", label: "Date", type: "date" },
    {
        name: "category",
        label: "Category",
        type: "select",
        options: [
            { value: "events", label: "Events" },
            { value: "awards", label: "Awards" },
        ],
    },
    { name: "image", label: "Image", type: "block", block: DamImageBlock, schemaBlockName: "DamImage" },
];

function createTools({
    fields: toolFields = fields,
    initialValues = { title: "Hello", date: "2026-01-31", category: "events", image: DamImageBlock.defaultValues() },
}: { fields?: AiModeFormField[]; initialValues?: Record<string, unknown> } = {}) {
    const form = createForm<Record<string, unknown>>({
        onSubmit: vi.fn(),
        initialValues,
        validate: (values) => (values.title ? {} : { title: "Required" }),
    });
    // A field is part of the form state only while it is registered, as it is while the form renders it.
    for (const { name } of toolFields) {
        form.registerField(name, () => undefined, { value: true, dirty: true });
    }
    const tools = createFormTools({ entityName: "news", entityLabel: "news article", fields: toolFields, form, blockContext: {} as BlockContext });
    const call = (name: string, args: Record<string, unknown>) => findTool(tools, name).handler(args, createTestToolHelpers());
    return { form, tools, call };
}

function findTool(tools: AiModeTool[], name: string) {
    const tool = tools.find((candidate) => candidate.name === name);
    if (!tool) {
        throw new Error(`No tool "${name}"`);
    }
    return tool;
}

it("names the tools after the entity", () => {
    expect(createTools().tools.map(({ name }) => name)).toEqual([
        "get_news_form_state",
        "get_news_form_options",
        "set_news_form_values",
        "edit_news_form_blocks",
    ]);
});

describe("get_<entity>_form_state", () => {
    it("returns the values, the changed fields, and the invalid ones", () => {
        const { form, call } = createTools();
        form.change("title", "");

        expect(call("get_news_form_state", {})).toEqual({
            values: { title: "", date: "2026-01-31", category: { value: "events", label: "Events" }, image: expect.any(Object) },
            changedFields: ["title"],
            invalidFields: ["title"],
        });
    });

    describe("a date", () => {
        const originalTimeZone = process.env.TZ;
        beforeEach(() => {
            process.env.TZ = "Europe/Vienna";
        });
        afterEach(() => {
            process.env.TZ = originalTimeZone;
        });

        it.each([
            ["2026-07-10T22:55:55.649Z", "2026-07-11"],
            [new Date("2026-07-10T22:55:55.649Z"), "2026-07-11"],
            ["2026-07-10", "2026-07-10"],
            [null, null],
        ])("reads %o as %o, the date the user sees and the format the setter takes", (date, expected) => {
            const { call } = createTools({ initialValues: { title: "Hello", date, image: DamImageBlock.defaultValues() } });

            expect(call("get_news_form_state", {})).toMatchObject({ values: { date: expected } });
        });
    });

    it("reads a select without a value as null", () => {
        const { call } = createTools({ initialValues: { title: "Hello", image: DamImageBlock.defaultValues() } });

        expect(call("get_news_form_state", {})).toMatchObject({ values: { category: null } });
    });

    it("reads a selected option with an empty value with its label", () => {
        const { call } = createTools({
            fields: [{ name: "category", label: "Category", type: "select", options: [{ value: "", label: "None" }] }],
            initialValues: { category: "" },
        });

        expect(call("get_news_form_state", {})).toMatchObject({ values: { category: { value: "", label: "None" } } });
    });
});

describe("get_<entity>_form_options", () => {
    it("lists the options of a select by value and label", async () => {
        const { call } = createTools();

        expect(await call("get_news_form_options", { field: "category" })).toEqual([
            { value: "events", label: "Events" },
            { value: "awards", label: "Awards" },
        ]);
    });
});

describe("set_<entity>_form_values", () => {
    it("describes each field in the schema, with the options of a select", () => {
        const { tools } = createTools();

        expect(findTool(tools, "set_news_form_values").inputSchema).toMatchObject({
            properties: {
                values: {
                    properties: {
                        title: { type: "string" },
                        date: { type: "string" },
                        category: { type: "string", enum: ["events", "awards"] },
                    },
                },
            },
        });
    });

    it("sets the values as unsaved changes", async () => {
        const { form, call } = createTools();

        expect(await call("set_news_form_values", { values: { title: "Award won", category: "awards" } })).toContain("The changes are unsaved");
        expect(form.getState().values).toMatchObject({ title: "Award won", category: "awards" });
        expect(form.getState().dirty).toBe(true);
    });

    it.each([
        [{ subtitle: "x" }, '"subtitle" is no field this tool can set'],
        [{ date: "31.01.2026" }, '"date" must be an existing date in the format YYYY-MM-DD'],
        [{ date: "2026-13-45" }, '"date" must be an existing date in the format YYYY-MM-DD'],
        [{ date: "2026-02-30" }, '"date" must be an existing date in the format YYYY-MM-DD'],
        [{ date: "2026-1-5" }, '"date" must be an existing date in the format YYYY-MM-DD'],
        [{ category: "sports" }, '"category" must be one of: events, awards'],
        [{ title: 42 }, '"title" must be a string'],
        [{ image: {} }, '"image" is no field this tool can set'],
    ])("refuses %o and changes no field", async (values, message) => {
        const { form, call } = createTools();

        await expect(async () => call("set_news_form_values", { values: { title: "Changed", ...values } })).rejects.toThrow(message);
        expect(form.getState().values.title).toBe("Hello");
    });
});

describe("edit_<entity>_form_blocks", () => {
    function createBlocksTools({
        onConvert,
        isBlockInsertable,
    }: { onConvert?: () => void; isBlockInsertable?: (block: BlockInterface) => boolean } = {}) {
        const { ContentBlock } = createTestBlocks({ onConvert });
        const form = createForm<Record<string, unknown>>({
            onSubmit: vi.fn(),
            initialValues: { title: "Hello", content: { blocks: [textItem("a"), teaserItem("t")] } },
        });
        form.registerField("title", () => undefined, { value: true });
        form.registerField("content", () => undefined, { value: true, dirty: true });
        const tools = createFormTools({
            entityName: "news",
            entityLabel: "news article",
            fields: [
                { name: "title", label: "Title", type: "text" },
                { name: "content", label: "Content", type: "block", block: ContentBlock, schemaBlockName: "NewsContent" },
            ],
            form,
            blockContext: {} as BlockContext,
            isBlockInsertable,
        });
        const clearTextSelection = vi.fn();
        const call = (args: Record<string, unknown>) =>
            findTool(tools, "edit_news_form_blocks").handler(args, createTestToolHelpers({ clearTextSelection }));
        const getContent = () => form.getState().values.content as { blocks: Array<ReturnType<typeof teaserItem>> };
        const getKeys = () => getContent().blocks.map(({ key }) => key);
        return { form, tools, call, getContent, getKeys, clearTextSelection };
    }

    it("is offered only by a form with a block field, and names the block to start the schema lookup at", () => {
        const formWithoutBlocks = createForm<Record<string, unknown>>({ onSubmit: vi.fn() });
        const toolsWithoutBlocks = createFormTools({
            entityName: "news",
            entityLabel: "news article",
            fields: [{ name: "title", label: "Title", type: "text" }],
            form: formWithoutBlocks,
            blockContext: {} as BlockContext,
        });
        expect(toolsWithoutBlocks.map(({ name }) => name)).not.toContain("edit_news_form_blocks");

        const { description } = findTool(createBlocksTools().tools, "edit_news_form_blocks");
        expect(description).toContain("The routes start with 'content', the 'NewsContent' block.");
    });

    it("reports the routes of the blocks in the form's state", () => {
        const { tools } = createBlocksTools();

        const state = findTool(tools, "get_news_form_state").handler({}, createTestToolHelpers()) as {
            values: { content: { blocks: Array<{ key: string; route: string; blocks?: Array<{ route: string }> }> } };
        };

        expect(state.values.content.blocks.map(({ route }) => route)).toEqual(["content/a", "content/t"]);
        expect(state.values.content.blocks[1].blocks?.map(({ route }) => route)).toEqual(["content/t/items/item1", "content/t/items/item2"]);
    });

    it("changes blocks at any depth of the field as unsaved changes, and forgets the selected text", async () => {
        const { form, call, getContent, getKeys, clearTextSelection } = createBlocksTools();

        const result = await call({
            operations: [
                { operation: "remove", route: "content/a" },
                { operation: "insert", route: "content", type: "text", props: { text: "New" } },
                { operation: "update", route: "content/t/items/item1", props: { text: "Changed" } },
            ],
        });

        expect(result).toMatchObject({ message: expect.stringMatching(/^Applied 3 changes to the news article form/) });
        expect(getKeys()).toHaveLength(2);
        expect(getKeys()[0]).toBe("t");
        expect(getContent().blocks[0].props.items.blocks[0].props.text).toBe("Changed");
        expect(form.getState().dirty).toBe(true);
        expect(clearTextSelection).toHaveBeenCalledTimes(1);
    });

    it("refers the agent to the form's state for the routes of the blocks, not to the page editor's", async () => {
        const { tools, call } = createBlocksTools();

        const { inputSchema } = findTool(tools, "edit_news_form_blocks");
        expect(JSON.stringify(inputSchema)).toContain("get_news_form_state");
        expect(JSON.stringify(inputSchema)).not.toContain("get_page_state");
        await expect(async () => call({ operations: [{ operation: "remove" }] })).rejects.toThrow(
            'Operation 1 ("remove") needs a "route", the route of the block to act on, as get_news_form_state reports it.',
        );
    });

    it("refuses a route that doesn't start at a block field", async () => {
        const { call } = createBlocksTools();

        await expect(async () => call({ operations: [{ operation: "update", route: "title", props: {} }] })).rejects.toThrow(
            'The route "title" does not start at a block that can be edited. A route starts with one of: content.',
        );
    });

    it("doesn't insert a block the content scope doesn't offer", async () => {
        const { call, getKeys } = createBlocksTools({ isBlockInsertable: () => false });

        await expect(async () =>
            call({ operations: [{ operation: "insert", route: "content", type: "text", props: { text: "New" } }] }),
        ).rejects.toThrow();
        expect(getKeys()).toEqual(["a", "t"]);
    });

    it("rejects the batch when the field changed while it was prepared, rather than undoing that change", async () => {
        const formHolder: { form?: ReturnType<typeof createBlocksTools>["form"] } = {};
        const tools = createBlocksTools({ onConvert: () => formHolder.form?.change("content", { blocks: [textItem("c")] }) });
        formHolder.form = tools.form;

        await expect(async () =>
            tools.call({ operations: [{ operation: "insert", route: "content", type: "text", props: { text: "New" } }] }),
        ).rejects.toThrow("The news article form changed while the edits were prepared");
        expect(tools.getKeys()).toEqual(["c"]);
    });
});

describe("a single block field", () => {
    // Converts like a link block that declares the fields "url" and "openInNewWindow".
    const linkBlock = {
        defaultValues: () => ({ url: "", openInNewWindow: false }),
        output2State: async (output: Record<string, unknown>) => ({ url: output.url, openInNewWindow: output.openInNewWindow }),
        state2Output: (state: unknown) => state,
        isValid: async () => true,
        extractTextContents: () => [],
    } as unknown as BlockInterface;

    // Converts like a link block that is a one-of block of an internal and an external link.
    const oneOfLinkBlock = {
        defaultValues: () => ({ attachedBlocks: [], activeType: undefined }),
        output2State: async ({ attachedBlocks, activeType }: Record<string, unknown>) => ({ attachedBlocks, activeType }),
        state2Output: (state: unknown) => state,
        isValid: async () => true,
        extractTextContents: () => [],
    } as unknown as BlockInterface;

    function createLinkTools({
        block = linkBlock,
        target = { url: "https://example.com", openInNewWindow: true },
        schemaBlockName,
    }: { block?: BlockInterface; target?: unknown; schemaBlockName?: string } = {}) {
        const form = createForm<Record<string, unknown>>({ onSubmit: vi.fn(), initialValues: { target } });
        form.registerField("target", () => undefined, { value: true });
        const tools = createFormTools({
            entityName: "redirect",
            entityLabel: "redirect",
            fields: [{ name: "target", label: "Target", type: "block", block, schemaBlockName }],
            form,
            blockContext: {} as BlockContext,
        });
        const update = (props: Record<string, unknown>) =>
            findTool(tools, "edit_redirect_form_blocks").handler(
                { operations: [{ operation: "update", route: "target", props }] },
                createTestToolHelpers(),
            );
        return { form, tools, update };
    }

    it("updates the block by its route, merged into its current content", async () => {
        const { form, update } = createLinkTools({ schemaBlockName: "RedirectsLink" });

        await update({ url: "https://example.org" });

        expect(form.getState().values.target).toEqual({ url: "https://example.org", openInNewWindow: true });
    });

    it("refuses a field the block doesn't have, and names the block to look up", async () => {
        const { form, update } = createLinkTools({ schemaBlockName: "RedirectsLink" });

        await expect(async () => update({ href: "https://example.org" })).rejects.toThrow('call get_block_schema for "RedirectsLink"');
        expect(form.getState().values.target).toEqual({ url: "https://example.com", openInNewWindow: true });
    });

    it("can only be read without its name in block-meta", () => {
        const { tools } = createLinkTools();

        expect(tools.map(({ name }) => name)).not.toContain("edit_redirect_form_blocks");
        expect(findTool(tools, "set_redirect_form_values").description).toContain("The fields target can't be changed.");
    });

    it("refuses a one-of type without an attachment of that type, which the admin couldn't render, but switches it with one", async () => {
        const target = { attachedBlocks: [{ type: "internal", props: { targetPage: null } }], activeType: "internal" };
        const { form, update } = createLinkTools({ block: oneOfLinkBlock, target, schemaBlockName: "RedirectsLink" });

        await expect(async () => update({ activeType: "external" })).rejects.toThrow(
            'also pass "attachedBlocks" with an entry of the type "external"',
        );
        expect(form.getState().values.target).toMatchObject({ activeType: "internal" });

        await update({ activeType: "external", attachedBlocks: [{ type: "external", props: { targetUrl: "https://example.org" } }] });
        expect(form.getState().values.target).toEqual({
            activeType: "external",
            attachedBlocks: [
                { type: "internal", props: { targetPage: null } },
                { type: "external", props: { targetUrl: "https://example.org" } },
            ],
        });
    });

    it("keeps the attached blocks of the other types when switching the type, as the admin does, so switching back restores them", async () => {
        const target = {
            attachedBlocks: [
                { type: "internal", props: { targetPage: null } },
                { type: "external", props: { targetUrl: "https://example.org" } },
            ],
            activeType: "external",
        };
        const { form, update } = createLinkTools({ block: oneOfLinkBlock, target, schemaBlockName: "RedirectsLink" });

        await update({ activeType: "internal" });
        expect(form.getState().values.target).toEqual({ ...target, activeType: "internal" });

        await update({ attachedBlocks: [{ type: "external", props: { targetUrl: "https://example.com" } }] });
        expect(form.getState().values.target).toEqual({
            activeType: "internal",
            attachedBlocks: [
                { type: "internal", props: { targetPage: null } },
                { type: "external", props: { targetUrl: "https://example.com" } },
            ],
        });
    });
});

describe("fields beyond text", () => {
    const countries = [
        { id: "at", label: "Austria" },
        { id: "de", label: "Germany" },
    ];
    const manufacturers = [
        { id: "m1", name: "Alpine", country: "at" },
        { id: "m2", name: "Bavaria", country: "de" },
    ];
    const tags = [
        { id: "t1", title: "New" },
        { id: "t2", title: "Sale" },
    ];

    function createProductTools({
        whileLoadingManufacturers,
    }: { whileLoadingManufacturers?: (form: FormApi<Record<string, unknown>>) => void } = {}) {
        const form = createForm<Record<string, unknown>>({
            onSubmit: vi.fn(),
            initialValues: {
                inStock: false,
                additionalTypes: [],
                manufacturerCountry: countries[0],
                manufacturer: null,
                tags: [],
                address: { street: "Main St" },
            },
        });
        for (const name of ["inStock", "additionalTypes", "manufacturerCountry", "manufacturer", "tags", "address.street"]) {
            form.registerField(name, () => undefined, { value: true });
        }
        const tools = createFormTools({
            entityName: "product",
            entityLabel: "product",
            fields: [
                { name: "inStock", label: "In stock", type: "boolean" },
                {
                    name: "additionalTypes",
                    label: "Additional types",
                    type: "multiSelect",
                    options: [
                        { value: "cap", label: "Cap" },
                        { value: "tie", label: "Tie" },
                    ],
                },
                {
                    name: "manufacturerCountry",
                    label: "Manufacturer country",
                    type: "reference",
                    loadOptions: async () => countries,
                    getOptionLabel: (option) => String(option.label),
                },
                {
                    name: "manufacturer",
                    label: "Manufacturer",
                    type: "reference",
                    // As in the product form, the manufacturers are those of the selected country.
                    loadOptions: async (values) => {
                        whileLoadingManufacturers?.(form);
                        return manufacturers.filter(({ country }) => country === (values.manufacturerCountry as { id: string } | null)?.id);
                    },
                    getOptionLabel: (option) => String(option.name),
                },
                {
                    name: "tags",
                    label: "Tags",
                    type: "reference",
                    multiple: true,
                    loadOptions: async () => tags,
                    getOptionLabel: (option) => String(option.title),
                },
                { name: "address.street", label: "Street", type: "text" },
            ],
            form,
            blockContext: {} as BlockContext,
        });
        const call = (name: string, args: Record<string, unknown>) => findTool(tools, name).handler(args, createTestToolHelpers());
        return { form, tools, call };
    }

    it("reads a multi-select as the values and labels of the selected options", async () => {
        const { form, call } = createProductTools();
        form.change("additionalTypes", ["tie"]);

        expect(await call("get_product_form_state", {})).toMatchObject({ values: { additionalTypes: [{ value: "tie", label: "Tie" }] } });
        expect(await call("get_product_form_options", { field: "additionalTypes" })).toEqual([
            { value: "cap", label: "Cap" },
            { value: "tie", label: "Tie" },
        ]);
    });

    it("lists the options of a reference field by ID and label", async () => {
        const { call } = createProductTools();

        expect(await call("get_product_form_options", { field: "manufacturer" })).toEqual([{ id: "m1", label: "Alpine" }]);
    });

    it("sets references by ID", async () => {
        const { form, call } = createProductTools();

        await call("set_product_form_values", { values: { manufacturer: "m1", tags: ["t2", "t1"] } });

        expect(form.getState().values).toMatchObject({ manufacturer: manufacturers[0], tags: [tags[1], tags[0]] });
    });

    it("loads the options for the form's current values, not for the other values of the same call", async () => {
        const { form, call } = createProductTools();

        await expect(async () => call("set_product_form_values", { values: { manufacturerCountry: "de", manufacturer: "m2" } })).rejects.toThrow(
            '"m2" is no option of "manufacturer"',
        );
        expect(form.getState().values).toMatchObject({ manufacturerCountry: countries[0], manufacturer: null });

        await call("set_product_form_values", { values: { manufacturerCountry: "de" } });
        await call("set_product_form_values", { values: { manufacturer: "m2" } });

        expect(form.getState().values).toMatchObject({ manufacturerCountry: countries[1], manufacturer: manufacturers[1] });
    });

    it("refuses the values when the user changed the form while the options were loaded", async () => {
        const { form, call } = createProductTools({ whileLoadingManufacturers: (form) => form.change("manufacturerCountry", countries[1]) });

        await expect(async () => call("set_product_form_values", { values: { manufacturer: "m1", inStock: true } })).rejects.toThrow(
            "The product form changed while the options were loaded. No field was changed.",
        );
        expect(form.getState().values).toMatchObject({ manufacturerCountry: countries[1], manufacturer: null, inStock: false });
    });

    it("reads a reference as the ID and label of the selected option", async () => {
        const { call } = createProductTools();

        expect(await call("get_product_form_state", {})).toMatchObject({
            values: { manufacturerCountry: { id: "at", label: "Austria" }, manufacturer: null },
        });
    });

    it("sets a checkbox, a multi-select, and a nested field", async () => {
        const { form, call } = createProductTools();

        await call("set_product_form_values", { values: { inStock: true, additionalTypes: ["tie"], "address.street": "Side St" } });

        expect(form.getState().values).toMatchObject({ inStock: true, additionalTypes: ["tie"], address: { street: "Side St" } });
    });

    it.each([
        [{ manufacturer: "m2" }, '"m2" is no option of "manufacturer"'],
        [{ tags: "t1" }, '"tags" must be a list of IDs'],
        [{ inStock: "yes" }, '"inStock" must be true or false'],
        [{ additionalTypes: ["shirt"] }, '"additionalTypes" must be a list of: cap, tie'],
    ])("refuses %o and changes no field", async (values, message) => {
        const { form, call } = createProductTools();

        await expect(async () => call("set_product_form_values", { values: { "address.street": "Changed", ...values } })).rejects.toThrow(message);
        expect(form.getState().values).toMatchObject({ address: { street: "Main St" } });
    });
});
