import type { IconName } from "../../../../components/icon/iconRegistry";
import { type ContentStatus, type NewsArticle, newsCategories } from "../cmsData";
import { defaultSort, type NewsColumnId, type Sort } from "./newsColumns";

export type FilterFieldId = "status" | "category" | "author" | "date";

interface FilterFieldOption {
    value: string;
    label: string;
}

export interface FilterFieldDefinition {
    id: FilterFieldId;
    label: string;
    icon: IconName;
    options: FilterFieldOption[];
    matches: (article: NewsArticle, value: string) => boolean;
}

/** The newest article is from the end of November, so the date ranges count back from there. */
const referenceDate = new Date("2026-12-01");

function daysAgo(isoDate: string) {
    return (referenceDate.getTime() - new Date(isoDate).getTime()) / 86_400_000;
}

const statusLabels: Record<ContentStatus, string> = { published: "Published", unpublished: "Unpublished", archived: "Archived" };

export const filterFields: FilterFieldDefinition[] = [
    {
        id: "status",
        label: "Status",
        icon: "status",
        options: (Object.keys(statusLabels) as ContentStatus[]).map((value) => ({ value, label: statusLabels[value] })),
        matches: (article, value) => article.status === value,
    },
    {
        id: "category",
        label: "Category",
        icon: "tag",
        options: newsCategories.map((value) => ({ value, label: value })),
        matches: (article, value) => article.category === value,
    },
    {
        id: "author",
        label: "Author",
        icon: "user",
        options: ["Anna Klein", "Max Mustermann", "Lena Berger"].map((value) => ({ value, label: value })),
        matches: (article, value) => article.author === value,
    },
    {
        id: "date",
        label: "Date",
        icon: "calendar",
        options: [
            { value: "30", label: "Last 30 days" },
            { value: "90", label: "Last 90 days" },
            { value: "older", label: "Older than 90 days" },
        ],
        matches: (article, value) => (value === "older" ? daysAgo(article.date) > 90 : daysAgo(article.date) <= Number(value)),
    },
];

export function findFilterField(id: FilterFieldId) {
    const field = filterFields.find((candidate) => candidate.id === id);
    if (field == null) {
        throw new Error(`Unknown filter field ${id}`);
    }
    return field;
}

/** Rows match when they have any of the condition's values. */
export interface FilterCondition {
    fieldId: FilterFieldId;
    values: string[];
}

export interface ViewState {
    filters: FilterCondition[];
    search: string;
    sort: Sort | null;
    /** The columns to sort by after `sort`, e.g. after Shift+click on a column title. */
    thenBy?: Sort[];
    columnIds: NewsColumnId[];
}

export type ViewVisibility = "private" | "team" | "everyone";

export const visibilityLabels: Record<ViewVisibility, string> = { private: "Only me", team: "Editorial team", everyone: "Everyone" };

export interface NewsView extends ViewState {
    id: string;
    name: string;
    /** `null` for the predefined views, which nobody owns. */
    owner: string | null;
    visibility: ViewVisibility;
}

export const currentUser = "Michaela Huber";

export const defaultColumnIds: NewsColumnId[] = ["title", "category", "author", "date", "status"];

const base: ViewState = { filters: [], search: "", sort: null, columnIds: defaultColumnIds };

export const initialViews: NewsView[] = [
    { ...base, id: "all", name: "All", owner: null, visibility: "everyone" },
    { ...base, id: "published", name: "Published", owner: null, visibility: "everyone", filters: [{ fieldId: "status", values: ["published"] }] },
    { ...base, id: "drafts", name: "Unpublished", owner: null, visibility: "everyone", filters: [{ fieldId: "status", values: ["unpublished"] }] },
    {
        ...base,
        id: "archive",
        name: "Archive",
        owner: null,
        visibility: "everyone",
        filters: [{ fieldId: "status", values: ["archived"] }],
        columnIds: ["title", "category", "date", "id"],
    },
    {
        ...base,
        id: "my-drafts",
        name: "My drafts",
        owner: currentUser,
        visibility: "private",
        filters: [
            { fieldId: "status", values: ["unpublished"] },
            { fieldId: "author", values: ["Anna Klein"] },
        ],
        sort: { columnId: "date", direction: "descending" },
    },
    {
        ...base,
        id: "press-recent",
        name: "Press, last 90 days",
        owner: currentUser,
        visibility: "team",
        filters: [
            { fieldId: "category", values: ["Press"] },
            { fieldId: "date", values: ["90"] },
        ],
        columnIds: ["title", "teaser", "date", "status"],
    },
    {
        ...base,
        id: "events-review",
        name: "Events to review",
        owner: "Lena Berger",
        visibility: "team",
        filters: [
            { fieldId: "category", values: ["Events"] },
            { fieldId: "status", values: ["unpublished"] },
        ],
    },
    {
        ...base,
        id: "product-news",
        name: "Product news",
        owner: "Max Mustermann",
        visibility: "everyone",
        filters: [{ fieldId: "category", values: ["Product"] }],
        sort: { columnId: "title", direction: "ascending" },
    },
];

export const initialTabIds = ["all", "published", "drafts", "my-drafts"];

export function filterArticles(articles: NewsArticle[], { filters, search }: Pick<ViewState, "filters" | "search">) {
    const query = search.trim().toLowerCase();
    return articles.filter(
        (article) =>
            (query === "" || `${article.title} ${article.teaser}`.toLowerCase().includes(query)) &&
            filters.every(({ fieldId, values }) => values.length === 0 || values.some((value) => findFilterField(fieldId).matches(article, value))),
    );
}

export function getViewState(view: NewsView): ViewState {
    return { filters: view.filters, search: view.search, sort: view.sort, thenBy: view.thenBy, columnIds: view.columnIds };
}

/** The columns the view sorts by, in their order: the first one, or newest first, and then the others. */
export function getSorts({ sort, thenBy = [] }: Pick<ViewState, "sort" | "thenBy">): Sort[] {
    return [sort ?? defaultSort, ...thenBy];
}

export function withSorts(state: ViewState, sorts: Sort[]): ViewState {
    return { ...state, sort: sorts[0] ?? null, thenBy: sorts.length > 1 ? sorts.slice(1) : undefined };
}

function isSameSorting(a: ViewState, b: ViewState) {
    return JSON.stringify(getSorts(a)) === JSON.stringify(getSorts(b));
}

export function isSameViewState(a: ViewState, b: ViewState) {
    return JSON.stringify([a.filters, a.search, a.columnIds]) === JSON.stringify([b.filters, b.search, b.columnIds]) && isSameSorting(a, b);
}

/** Lists the differences to the saved view, e.g. "filters and columns". */
export function describeChanges(saved: ViewState, current: ViewState) {
    const changes = [
        JSON.stringify(saved.filters) !== JSON.stringify(current.filters) || saved.search !== current.search ? "filters" : null,
        isSameSorting(saved, current) ? null : "sorting",
        JSON.stringify(saved.columnIds) !== JSON.stringify(current.columnIds) ? "columns" : null,
    ].filter((change) => change != null);
    return changes.length > 1 ? `${changes.slice(0, -1).join(", ")} and ${changes.at(-1)}` : (changes[0] ?? "");
}

export function describeCondition({ fieldId, values }: FilterCondition) {
    const field = findFilterField(fieldId);
    const labels = values.map((value) => field.options.find((option) => option.value === value)?.label ?? value);
    return { field: field.label, values: labels.join(" or ") };
}
