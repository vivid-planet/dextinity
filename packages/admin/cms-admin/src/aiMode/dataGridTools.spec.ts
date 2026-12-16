import { dataGridDateColumn, type GridColDef } from "@dextinity/admin";
import { describe, expect, it, vi } from "vitest";

import type { AiModeTool, AiModeWaitForOpenedPageOptions } from "./AiModeToolsets";
import { type AiModeDataGridState, createDataGridTools } from "./dataGridTools";
import { createTestToolHelpers } from "./testToolHelpers";

const columns: GridColDef[] = [
    { field: "title", headerName: "Title" },
    { ...dataGridDateColumn, field: "date", headerName: "Date" },
    { field: "category", headerName: "Category", type: "singleSelect", valueOptions: ["events", "awards"] },
    { field: "image", headerName: "Image", filterable: false, sortable: false },
    { field: "actions", type: "actions" },
];

const rows = [{ id: "1", title: "Award won", date: "2026-01-31", category: "awards", image: { damFileId: "2" } }];

/**
 * Stands in for the URL state of `useDataGridRemote`: a change takes effect only on the next render, and each handler
 * writes the state of the render it belongs to, so a second change in the same render would undo the first.
 */
function createGridState() {
    let state: AiModeDataGridState;
    const render = (next: Omit<AiModeDataGridState, "onFilterModelChange" | "onSortModelChange" | "onPaginationModelChange">) => {
        const rendered = next;
        state = {
            ...rendered,
            onFilterModelChange: (filterModel) => setTimeout(() => render({ ...rendered, filterModel })),
            onSortModelChange: (sortModel) => setTimeout(() => render({ ...rendered, sortModel })),
            onPaginationModelChange: (paginationModel) => setTimeout(() => render({ ...rendered, paginationModel })),
        };
    };
    render({ filterModel: { items: [] }, sortModel: [], paginationModel: { page: 3, pageSize: 25 } });
    return { getState: () => state };
}

function createTools({
    isLoading = false,
    forms = { openEditForm: vi.fn(), openAddForm: vi.fn() },
    gridColumns = columns,
    gridRows = rows,
    isPaged = true,
}: {
    isLoading?: boolean;
    isPaged?: boolean;
    forms?: { openEditForm?: (id: string) => void; openAddForm?: () => void };
    gridColumns?: GridColDef[];
    gridRows?: Array<Record<string, unknown>>;
} = {}) {
    const gridState = createGridState();
    const grid = isPaged ? gridState : { getState: () => ({ ...gridState.getState(), onPaginationModelChange: undefined }) };
    const tools = createDataGridTools({
        entityName: "news",
        entityLabel: "news articles",
        columns: gridColumns,
        getState: grid.getState,
        rows: gridRows,
        totalCount: 1,
        isLoading,
        ...forms,
    });
    const waitForOpenedPage = vi.fn(async ({ result }: AiModeWaitForOpenedPageOptions) => result);
    const call = (name: string, args: Record<string, unknown> = {}) =>
        findTool(tools, name).handler(args, createTestToolHelpers({ waitForOpenedPage }));
    return { ...grid, tools, call, waitForOpenedPage };
}

function findTool(tools: AiModeTool[], name: string) {
    const tool = tools.find((candidate) => candidate.name === name);
    if (!tool) {
        throw new Error(`No tool "${name}"`);
    }
    return tool;
}

const waitForRender = () => new Promise((resolve) => setTimeout(resolve, 20));

describe("get_<entity>_grid_rows", () => {
    it("returns the rows with the columns the agent can read, and the view of the grid", () => {
        const { call } = createTools();

        expect(call("get_news_grid_rows")).toEqual({
            rows: [{ id: "1", title: "Award won", date: "2026-01-31", category: "awards" }],
            totalCount: 1,
            search: "",
            filters: [],
            sort: [],
            page: 3,
            pageSize: 25,
        });
    });

    it("reads a column of a nested field, such as an address", () => {
        const { call } = createTools({
            gridColumns: [{ field: "address.zip", headerName: "ZIP" }],
            gridRows: [
                { id: "1", address: { zip: "1010" } },
                { id: "2", address: null },
            ],
        });

        expect(call("get_news_grid_rows")).toMatchObject({ rows: [{ id: "1", "address.zip": "1010" }, { id: "2" }] });
    });

    it("reads the value a column shows with its valueGetter, such as the name of a related entity", () => {
        const { call } = createTools({
            gridColumns: [
                { field: "manufacturer", headerName: "Manufacturer", valueGetter: (_value, row) => row.manufacturer?.name },
                {
                    field: "category",
                    headerName: "Category",
                    valueGetter: (_value, _row, _column, apiRef) => apiRef.current.getRowsCount(),
                },
            ],
            gridRows: [{ id: "1", manufacturer: { id: "2", name: "Acme" }, category: "tools" }],
        });

        expect(call("get_news_grid_rows")).toMatchObject({ rows: [{ id: "1", manufacturer: "Acme", category: "tools" }] });
    });

    it("names each column with its header and its description, so that the agent knows e.g. the currency of a price", () => {
        const { tools } = createTools({
            gridColumns: [
                { field: "title", headerName: "Title" },
                { field: "price", headerName: "Price", description: "In euros" },
                { field: "slug" },
            ],
        });

        expect(findTool(tools, "get_news_grid_rows").description).toContain("title (Title), price (Price: In euros), slug that are");
    });

    it("says that the rows are still loading rather than returning those of the previous view", () => {
        const { call } = createTools({ isLoading: true });

        expect(call("get_news_grid_rows")).toMatch(/still loading/);
    });
});

describe("set_<entity>_grid_view", () => {
    it("offers no page for a grid without paging, and refuses one", async () => {
        const { tools, call } = createTools({ isPaged: false });
        const setView = findTool(tools, "set_news_grid_view");

        expect(setView.inputSchema.properties).not.toHaveProperty("page");
        expect(call("get_news_grid_rows")).not.toHaveProperty("page");
        await expect(call("set_news_grid_view", { page: 1 })).rejects.toThrow('leave out "page"');
    });

    it("lists the filterable columns with their operators", () => {
        const { tools } = createTools();
        const { description } = findTool(tools, "set_news_grid_view");

        expect(description).toContain("title (contains,");
        expect(description).toContain("date (is, not, after, onOrAfter, before, onOrBefore, isEmpty, isNotEmpty)");
        expect(description).toContain("category (is, not, isAnyOf; values: events, awards)");
        expect(description).not.toContain("image (");
    });

    it("applies a search, filters, and sorting together, one render after another, and goes back to the first page", async () => {
        const { call, getState } = createTools();

        await call("set_news_grid_view", {
            search: "award won",
            filters: [{ field: "category", operator: "is", value: "awards" }],
            sort: [{ field: "date", direction: "desc" }],
        });
        await waitForRender();

        expect(getState()).toMatchObject({
            filterModel: { items: [{ field: "category", operator: "is", value: "awards" }], quickFilterValues: ["award", "won"] },
            sortModel: [{ field: "date", sort: "desc" }],
            paginationModel: { page: 0 },
        });
    });

    it("keeps the page when only the sorting changes", async () => {
        const { call, getState } = createTools();

        await call("set_news_grid_view", { sort: [{ field: "title", direction: "asc" }] });
        await waitForRender();

        expect(getState().paginationModel.page).toBe(3);
    });

    it.each([
        [{ filters: [{ field: "image", operator: "contains", value: "x" }] }, '"image" is no column that can be filtered'],
        [{ filters: [{ field: "date", operator: "contains", value: "x" }] }, '"contains" is no operator of the column "date"'],
        [
            { filters: [{ field: "category", operator: "is", value: "Awards" }] },
            'Filter 1 ("category" is) takes one of: events, awards, but got "Awards"',
        ],
        [{ filters: [{ field: "category", operator: "isAnyOf", value: "awards" }] }, "takes a list of values"],
        [{ filters: [{ field: "category", operator: "isAnyOf", value: ["awards", "sports"] }] }, 'takes one of: events, awards, but got "sports"'],
        [{ filters: [{ field: "date", operator: "after", value: "2026-13-45" }] }, "takes an existing date in the format YYYY-MM-DD"],
        [{ sort: [{ field: "image", direction: "asc" }] }, '"image" is no column the grid can be sorted by'],
        [{ sort: [{ field: "title", direction: "up" }] }, 'the direction must be "asc" or "desc"'],
        [{ page: -1 }, '"page" must be a page number'],
    ])("refuses %o and changes nothing", async (args, message) => {
        const { call, getState } = createTools();
        const state = getState();

        await expect(async () => call("set_news_grid_view", { search: "award", ...args })).rejects.toThrow(message);
        await waitForRender();

        expect(getState()).toBe(state);
    });
});

it("runs every tool without the user's approval, because none changes data", () => {
    const { tools } = createTools();

    expect(tools.map(({ name, readOnlyHint }) => [name, readOnlyHint])).toEqual([
        ["get_news_grid_rows", true],
        ["set_news_grid_view", true],
        ["open_news_form", true],
    ]);
});

describe("open_<entity>_form", () => {
    it("opens the form of a row, or the form for a new one without an ID", () => {
        const openEditForm = vi.fn();
        const openAddForm = vi.fn();
        const { call } = createTools({ forms: { openEditForm, openAddForm } });

        call("open_news_form", { id: "1" });
        call("open_news_form");

        expect(openEditForm.mock.calls).toEqual([["1"]]);
        expect(openAddForm).toHaveBeenCalledTimes(1);
    });

    it("returns once the entity's form is open, for the row or for a new one", async () => {
        const { call, waitForOpenedPage } = createTools();

        await call("open_news_form", { id: "1" });
        await call("open_news_form");

        const [isEditFormOpen, isAddFormOpen] = waitForOpenedPage.mock.calls.map(([{ isOpen }]) => isOpen);
        const formOf = (entityName: string, id: string | null) => ({
            id: `${entityName}_form`,
            description: "A form",
            context: { id, hasChanges: false },
        });
        expect(isEditFormOpen({ toolsets: [formOf("news", "2")], pathname: "/" })).toBe(false);
        expect(isEditFormOpen({ toolsets: [formOf("product", "1")], pathname: "/" })).toBe(false);
        expect(isEditFormOpen({ toolsets: [formOf("news", "1")], pathname: "/" })).toBe(true);
        expect(isAddFormOpen({ toolsets: [formOf("news", "1")], pathname: "/" })).toBe(false);
        expect(isAddFormOpen({ toolsets: [formOf("news", null)], pathname: "/" })).toBe(true);
    });

    it("isn't offered for a grid without a form, nor named by the rows tool", () => {
        const { tools } = createTools({ forms: {} });

        expect(tools.map(({ name }) => name)).not.toContain("open_news_form");
        expect(findTool(tools, "get_news_grid_rows").description).not.toContain("open_news_form");
    });

    it("requires an ID for a grid without a form for a new one", () => {
        const openEditForm = vi.fn();
        const { tools, call } = createTools({ forms: { openEditForm } });

        expect(findTool(tools, "open_news_form").inputSchema).toMatchObject({ required: ["id"] });
        expect(() => call("open_news_form")).toThrow('"id" is missing.');
        expect(openEditForm).not.toHaveBeenCalled();
    });
});
