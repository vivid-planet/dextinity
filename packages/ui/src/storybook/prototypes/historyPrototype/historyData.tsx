import { Icon } from "../../../components/icon/Icon";
import type { SideNavGroup } from "../../../components/sideNav/SideNav";
import type { StatusIndicatorStatus } from "../../../components/statusIndicator/StatusIndicator";

export type ProductStatus = "draft" | "active" | "discontinued";

export interface Product {
    id: string;
    name: string;
    sku: string;
    manufacturer: string;
    category: string;
    status: ProductStatus;
    price: number | null;
    stock: number | null;
    description: string;
}

export type ItemType = "product" | "manufacturer";
export type ChangeType = "created" | "changed" | "deleted";
export type ChangeChannel = "app" | "assistant";

export interface FieldChange {
    /** The field's label, e.g. "Price (net)". */
    field: string;
    /** The formatted value, `null` for none: an empty field, or the time before the item was created or after it was deleted. */
    before: string | null;
    after: string | null;
    /** Who changed the field, when several people worked on the change. */
    by?: string;
}

/** The fields with free text, where a change usually edits some words; the value of any other field is replaced as a whole. */
export const textFields: ReadonlySet<string> = new Set(["Name", "Description"]);

/** What one publish changed. */
export interface Change {
    id: string;
    itemId: string;
    /** The variant of the product that changed, if it isn't the product itself. */
    variant?: string;
    type: ChangeType;
    /** Local time, e.g. `2026-12-28T14:49:58`. */
    at: string;
    /** Everyone who worked on the change. */
    people: string[];
    /** Who published it, if it isn't its only author. */
    publishedBy?: string;
    channel: ChangeChannel;
    fields: FieldChange[];
}

/** An item with a history; it stays when the item itself is deleted. */
export interface HistoryItem {
    id: string;
    type: ItemType;
    name: string;
    deleted?: boolean;
}

/** The moment the sample data is from, so that "Today" stays right. */
export const now = new Date("2026-12-28T15:10:00");

export const currentUser = "Max Mustermann";

export const productStatuses: Record<ProductStatus, { label: string; indicator: StatusIndicatorStatus }> = {
    draft: { label: "Draft", indicator: "unpublished" },
    active: { label: "Active", indicator: "published" },
    discontinued: { label: "Discontinued", indicator: "archived" },
};

export function isProductStatus(value: string): value is ProductStatus {
    return value in productStatuses;
}

export const itemTypeLabels: Record<ItemType, string> = { product: "Product", manufacturer: "Manufacturer" };

export const manufacturers = ["Muster GmbH", "Example Woodworks", "Sample Lighting"];
export const categories = ["Desks", "Team desks", "Lighting", "Accessories"];

export const initialProducts: Product[] = [
    {
        id: "liftwork-pro",
        name: "LiftWork Pro 160",
        sku: "LW-PRO-160",
        manufacturer: "Muster GmbH",
        category: "Desks",
        status: "active",
        price: 1240,
        stock: 38,
        description:
            "The electric sit-stand desk for office teams. Two quiet motors move the top from 62 to 124 cm. The power strip, the USB hub and inductive charging are included.",
    },
    {
        id: "focus-one",
        name: "Focus One",
        sku: "FO-110",
        manufacturer: "Example Woodworks",
        category: "Desks",
        status: "active",
        price: 399,
        stock: 64,
        description: "The compact solid wood desk for small rooms.",
    },
    {
        id: "teamblock-4",
        name: "TeamBlock 4",
        sku: "TB-4",
        manufacturer: "Muster GmbH",
        category: "Team desks",
        status: "active",
        price: 3790,
        stock: 6,
        description: "The modular island for four in open offices.",
    },
    {
        id: "cornerflow-studio",
        name: "CornerFlow Studio",
        sku: "CF-STD",
        manufacturer: "Muster GmbH",
        category: "Desks",
        status: "draft",
        price: 1690,
        stock: 0,
        description: "The corner desk for creative work with several screens.",
    },
    {
        id: "desk-lamp",
        name: "Arc Desk Lamp",
        sku: "SL-ARC",
        manufacturer: "Sample Lighting",
        category: "Lighting",
        status: "active",
        price: 129,
        stock: 112,
        description: "Warm light with a dimmer in the base.",
    },
    {
        id: "monitor-arm",
        name: "Monitor Arm Duo",
        sku: "AC-ARM-2",
        manufacturer: "Muster GmbH",
        category: "Accessories",
        status: "active",
        price: 179,
        stock: 41,
        description: "Holds two screens of up to 32 inches.",
    },
    {
        id: "cable-tray",
        name: "Cable Tray",
        sku: "AC-TRAY",
        manufacturer: "Muster GmbH",
        category: "Accessories",
        status: "discontinued",
        price: 29,
        stock: 0,
        description: "Keeps cables below the top.",
    },
];

export const historyItems: HistoryItem[] = [
    ...initialProducts.map(({ id, name }): HistoryItem => ({ id, name, type: "product" })),
    { id: "focus-mini", name: "Focus One Mini", type: "product", deleted: true },
    { id: "example-woodworks", name: "Example Woodworks", type: "manufacturer" },
];

const anna = "Anna Klein";
const max = "Max Mustermann";
const lena = "Lena Berger";

function createCreation(id: string, itemId: string, at: string, values: Record<string, string>): Change {
    return {
        id,
        itemId,
        type: "created",
        at,
        people: [lena],
        channel: "app",
        fields: Object.entries(values).map(([field, after]) => ({ field, before: null, after })),
    };
}

/** Newest first. */
export const initialChanges: Change[] = [
    {
        id: "c24",
        itemId: "liftwork-pro",
        type: "changed",
        at: "2026-12-28T14:49:31",
        people: [anna, max],
        publishedBy: anna,
        channel: "app",
        fields: [
            { field: "Name", before: "LiftWork Pro", after: "LiftWork Pro 160", by: anna },
            {
                field: "Description",
                before: "The electric sit-stand desk for office teams. Two motors move the top from 62 to 124 cm. The power strip and the USB hub are included.",
                after: "The electric sit-stand desk for office teams. Two quiet motors move the top from 62 to 124 cm. The power strip, the USB hub and inductive charging are included.",
                by: anna,
            },
            { field: "Category", before: "Accessories", after: "Desks", by: max },
        ],
    },
    {
        id: "c23",
        itemId: "liftwork-pro",
        variant: "180 × 80 cm, walnut",
        type: "created",
        at: "2026-12-28T14:31:13",
        people: [max],
        channel: "app",
        fields: [
            { field: "Name", before: null, after: "180 × 80 cm, walnut" },
            { field: "SKU", before: null, after: "LW-PRO-180-W" },
            { field: "Price (net)", before: null, after: "Product’s price" },
            { field: "Stock", before: null, after: "2 units" },
        ],
    },
    {
        id: "c22",
        itemId: "liftwork-pro",
        type: "changed",
        at: "2026-12-28T11:15:20",
        people: [anna],
        channel: "assistant",
        fields: [{ field: "Price (net)", before: "€1,190.00", after: "€1,240.00" }],
    },
    {
        id: "c21",
        itemId: "desk-lamp",
        type: "changed",
        at: "2026-12-28T09:01:43",
        people: [lena],
        channel: "assistant",
        fields: [{ field: "Stock", before: "9 units", after: "112 units" }],
    },
    {
        id: "c20",
        itemId: "desk-lamp",
        type: "changed",
        at: "2026-12-27T15:00:48",
        people: [lena],
        channel: "app",
        fields: [{ field: "Name", before: "Arc Desk Light", after: "Arc Desk Lamp" }],
    },
    {
        id: "c19",
        itemId: "desk-lamp",
        type: "changed",
        at: "2026-12-27T15:00:26",
        people: [lena],
        channel: "app",
        fields: [{ field: "Name", before: "Arc Light", after: "Arc Desk Light" }],
    },
    {
        id: "c18",
        itemId: "desk-lamp",
        type: "changed",
        at: "2026-12-27T14:59:52",
        people: [lena],
        channel: "app",
        fields: [
            { field: "Name", before: "Arc Lamp", after: "Arc Light" },
            { field: "Status", before: "Draft", after: "Active" },
        ],
    },
    {
        id: "c17",
        itemId: "desk-lamp",
        type: "changed",
        at: "2026-12-27T14:57:35",
        people: [lena],
        channel: "app",
        fields: [{ field: "Name", before: "Lamp", after: "Arc Lamp" }],
    },
    {
        id: "c16",
        itemId: "focus-mini",
        type: "deleted",
        at: "2026-12-23T16:42:10",
        people: [anna],
        channel: "app",
        fields: [
            { field: "Name", before: "Focus One Mini", after: null },
            { field: "SKU", before: "FO-90", after: null },
            { field: "Manufacturer", before: "Example Woodworks", after: null },
            { field: "Category", before: "Desks", after: null },
            { field: "Status", before: "Discontinued", after: null },
            { field: "Price (net)", before: "€349.00", after: null },
            { field: "Stock", before: "0 units", after: null },
        ],
    },
    {
        id: "c15",
        itemId: "example-woodworks",
        type: "changed",
        at: "2026-12-22T10:20:05",
        people: [max],
        channel: "app",
        fields: [
            { field: "Contact", before: null, after: "orders@example.com" },
            { field: "Lead time", before: "4 weeks", after: "6 weeks" },
        ],
    },
    {
        id: "c14",
        itemId: "focus-one",
        type: "changed",
        at: "2026-12-21T13:53:33",
        people: [max],
        channel: "app",
        fields: [{ field: "Manufacturer", before: "Muster GmbH", after: "Example Woodworks" }],
    },
    {
        id: "c13",
        itemId: "liftwork-pro",
        type: "changed",
        at: "2026-12-18T16:19:36",
        people: [lena],
        channel: "app",
        fields: [{ field: "Stock", before: "12 units", after: "38 units" }],
    },
    {
        id: "c12",
        itemId: "liftwork-pro",
        variant: "140 × 70 cm, oak",
        type: "deleted",
        at: "2026-12-18T15:35:39",
        people: [lena],
        channel: "app",
        fields: [
            { field: "Name", before: "140 × 70 cm, oak", after: null },
            { field: "SKU", before: "LW-PRO-140-O", after: null },
            { field: "Price (net)", before: "€1,190.00", after: null },
            { field: "Stock", before: "0 units", after: null },
        ],
    },
    {
        id: "c11",
        itemId: "teamblock-4",
        type: "changed",
        at: "2026-12-16T14:35:35",
        people: [max],
        channel: "assistant",
        fields: [
            { field: "Price (net)", before: "€3,890.00", after: "€3,790.00" },
            { field: "Stock", before: "4 units", after: "6 units" },
        ],
    },
    {
        id: "c10",
        itemId: "cable-tray",
        type: "changed",
        at: "2026-12-14T09:12:00",
        people: [anna],
        channel: "app",
        fields: [{ field: "Status", before: "Active", after: "Discontinued" }],
    },
    {
        id: "c9",
        itemId: "liftwork-pro",
        type: "changed",
        at: "2026-12-11T10:05:12",
        people: [anna],
        channel: "app",
        fields: [{ field: "Price (net)", before: "€1,090.00", after: "€1,190.00" }],
    },
    {
        id: "c8",
        itemId: "monitor-arm",
        type: "created",
        at: "2026-12-09T11:19:13",
        people: [max],
        channel: "app",
        fields: [
            { field: "Name", before: null, after: "Monitor Arm Duo" },
            { field: "SKU", before: null, after: "AC-ARM-2" },
            { field: "Manufacturer", before: null, after: "Muster GmbH" },
            { field: "Category", before: null, after: "Accessories" },
            { field: "Status", before: null, after: "Active" },
            { field: "Price (net)", before: null, after: "€179.00" },
            { field: "Stock", before: null, after: "41 units" },
            { field: "Description", before: null, after: "Holds two screens of up to 32 inches." },
        ],
    },
    {
        id: "c7",
        itemId: "cornerflow-studio",
        type: "changed",
        at: "2026-12-04T13:53:33",
        people: [lena],
        channel: "app",
        fields: [{ field: "Price (net)", before: "€1,590.00", after: "€1,690.00" }],
    },
    createCreation("c6", "liftwork-pro", "2026-11-12T15:22:40", {
        Name: "LiftWork Pro",
        SKU: "LW-PRO-160",
        Manufacturer: "Muster GmbH",
        Category: "Accessories",
        Status: "Active",
        "Price (net)": "€1,090.00",
        Stock: "12 units",
        Description:
            "The electric sit-stand desk for office teams. Two motors move the top from 62 to 124 cm. The power strip and the USB hub are included.",
    }),
    {
        ...createCreation("c5", "liftwork-pro", "2026-11-12T15:21:30", {
            Name: "140 × 70 cm, oak",
            SKU: "LW-PRO-140-O",
            "Price (net)": "€1,190.00",
            Stock: "0 units",
        }),
        variant: "140 × 70 cm, oak",
    },
    createCreation("c4", "focus-one", "2026-11-12T15:20:08", {
        Name: "Focus One",
        SKU: "FO-110",
        Manufacturer: "Muster GmbH",
        Category: "Desks",
        Status: "Active",
        "Price (net)": "€399.00",
        Stock: "64 units",
        Description: "The compact solid wood desk for small rooms.",
    }),
    createCreation("c3", "teamblock-4", "2026-11-12T15:19:08", {
        Name: "TeamBlock 4",
        SKU: "TB-4",
        Manufacturer: "Muster GmbH",
        Category: "Team desks",
        Status: "Active",
        "Price (net)": "€3,890.00",
        Stock: "4 units",
        Description: "The modular island for four in open offices.",
    }),
    createCreation("c2", "cornerflow-studio", "2026-11-12T15:18:08", {
        Name: "CornerFlow Studio",
        SKU: "CF-STD",
        Manufacturer: "Muster GmbH",
        Category: "Desks",
        Status: "Draft",
        "Price (net)": "€1,590.00",
        Stock: "0 units",
        Description: "The corner desk for creative work with several screens.",
    }),
    createCreation("c1", "desk-lamp", "2026-11-12T15:17:08", {
        Name: "Lamp",
        SKU: "SL-ARC",
        Manufacturer: "Sample Lighting",
        Category: "Lighting",
        Status: "Draft",
        "Price (net)": "€129.00",
        Stock: "9 units",
        Description: "Warm light with a dimmer in the base.",
    }),
    createCreation("c0", "cable-tray", "2026-11-12T15:16:08", {
        Name: "Cable Tray",
        SKU: "AC-TRAY",
        Manufacturer: "Muster GmbH",
        Category: "Accessories",
        Status: "Active",
        "Price (net)": "€29.00",
        Stock: "0 units",
        Description: "Keeps cables below the top.",
    }),
    createCreation("b9", "focus-mini", "2026-11-12T15:15:08", {
        Name: "Focus One Mini",
        SKU: "FO-90",
        Manufacturer: "Example Woodworks",
        Category: "Desks",
        Status: "Discontinued",
        "Price (net)": "€349.00",
        Stock: "0 units",
    }),
    createCreation("b8", "example-woodworks", "2026-11-12T15:02:51", { Name: "Example Woodworks", "Lead time": "4 weeks" }),
];

export const historyNavGroups: SideNavGroup[] = [
    {
        label: "Catalog",
        items: [
            { id: "products", label: "Products", icon: <Icon name="package" />, href: "#products" },
            { id: "manufacturers", label: "Manufacturers", icon: <Icon name="truck" />, href: "#manufacturers" },
            { id: "history", label: "History", icon: <Icon name="history" />, href: "#history" },
        ],
    },
];

/** The label of a page in the sample data: an entry of the navigation, a product (`products/<id>`), or the history of an item (`history/<id>`). */
export function getHistoryPageLabel(pageId: string): string | undefined {
    const [section, id] = pageId.split("/");
    if (id == null) {
        return historyNavGroups.flatMap(({ items }) => items).find((item) => item.id === section)?.label;
    }
    if (section === "products") {
        return initialProducts.find((product) => product.id === id)?.name;
    }
    const item = section === "history" ? historyItems.find((candidate) => candidate.id === id) : undefined;
    return item != null ? `History of ${item.name}` : undefined;
}
