import { Icon } from "../../../components/icon/Icon";
import { interiorImage } from "../../sampleImages";
import type { LibraryFolder } from "../cmsPrototype/assetLibrary/assetLibraryData";
import type { ContentBlock, ContentPage } from "./contentLibraryData";
import { createLibraryAsset, type ScopeAsset } from "./scopeAssets";

interface ProductText {
    title: string;
    text: string;
}

interface ProductSubpage {
    /** The last part of the page's path, and of its id after the product's. */
    slug: string;
    label: string;
    intro: ProductText;
    /** Shown side by side. */
    facts?: ProductText[];
    /** Shown with the product's detail image. */
    detail?: ProductText;
    download?: "datasheet" | "assembly";
    status?: ContentPage["status"];
}

interface Product {
    id: string;
    name: string;
    claim: string;
    lead: string;
    facts: ProductText[];
    subpages: ProductSubpage[];
    status?: ContentPage["status"];
    /** Another product to look at when this one doesn't fit. */
    alternative: { id: string; title: string };
}

const products: Product[] = [
    {
        id: "focus-one",
        name: "Focus One",
        claim: "The compact solid wood desk for small rooms.",
        lead: "At 60 cm deep, the Focus One fits small studies too. The wooden A-frame carries a solid top, and the cables disappear in a duct.",
        facts: [
            { title: "60 cm deep", text: "110 or 130 cm wide, 75 cm high." },
            { title: "Solid wood", text: "Oiled oak, natural beech or white ash." },
            { title: "From € 399", text: "Power strip and cable duct included." },
        ],
        subpages: [
            {
                slug: "sizes",
                label: "Sizes & materials",
                intro: { title: "Two sizes, three woods", text: "Both sizes come in every wood." },
                facts: [
                    { title: "110 × 60 cm", text: "For a niche or a small study." },
                    { title: "130 × 60 cm", text: "With room for a monitor and a notebook." },
                ],
                download: "datasheet",
            },
            {
                slug: "drawer",
                label: "Drawer & cables",
                intro: { title: "A tidy desk", text: "Power strip and cables are below the top." },
                detail: { title: "Flat drawer", text: "On request, pens and notes are at hand below the top." },
            },
            {
                slug: "care",
                label: "Assembly & care",
                intro: { title: "Set up in 20 minutes", text: "Oil the top once a year, and wipe up liquids right away." },
                download: "assembly",
            },
        ],
        alternative: { id: "liftwork-pro", title: "Work sitting and standing: LiftWork Pro" },
    },
    {
        id: "liftwork-pro",
        name: "LiftWork Pro",
        claim: "The electric sit-stand desk for office teams.",
        lead: "Sit to write, stand for a call. Two motors move the top to the height you want, with power and USB right at the desk.",
        facts: [
            { title: "62 to 124 cm", text: "Electric height adjustment with two motors." },
            { title: "Three widths", text: "140, 160 or 180 cm." },
            { title: "From € 1,190", text: "USB hub and inductive charging included." },
        ],
        subpages: [
            {
                slug: "sizes",
                label: "Sizes & materials",
                intro: { title: "Three sizes, two frames", text: "The metal T-frame comes in black or white." },
                facts: [
                    { title: "140 × 70 cm", text: "Oiled oak, walnut or cherry veneer." },
                    { title: "160 × 80 cm", text: "Our most popular size." },
                    { title: "180 × 80 cm", text: "For two large monitors." },
                ],
                download: "datasheet",
            },
            {
                slug: "height-adjustment",
                label: "Height adjustment",
                intro: { title: "From sitting to standing", text: "Change your position several times a day, at the push of a button." },
                detail: { title: "Two quiet motors", text: "They lift the top evenly, also with monitors on it." },
            },
            {
                slug: "power",
                label: "Power & charging",
                intro: { title: "Power below the top", text: "The power strip is hidden, and the cables stay out of sight." },
                detail: { title: "Charge without a cable", text: "Put the phone on the inductive area; the USB hub is next to it." },
            },
            {
                slug: "care",
                label: "Assembly & care",
                intro: { title: "Set up by two people", text: "Connect the motors last, then run the desk up and down once." },
                download: "assembly",
            },
        ],
        alternative: { id: "focus-one", title: "Less space: Focus One" },
    },
    {
        id: "teamblock-4",
        name: "TeamBlock 4",
        claim: "The modular island for four in open offices.",
        lead: "Four workplaces share a center block with power, USB and network. Acoustic panels divide the places.",
        facts: [
            { title: "Four places", text: "120 × 80 cm each, on 240 × 240 cm." },
            { title: "Connected", text: "Power, USB and LAN in the center block." },
            { title: "From € 3,790", text: "Acoustic panels and lighting included." },
        ],
        subpages: [
            {
                slug: "layouts",
                label: "Layouts",
                intro: { title: "One island or many", text: "Place several islands next to each other as the team grows." },
                facts: [
                    { title: "4 people", text: "One island on 240 × 240 cm." },
                    { title: "8 people", text: "Two islands with a walkway between them." },
                    { title: "12 people", text: "Three islands in a row or around a corner." },
                ],
                download: "datasheet",
            },
            {
                slug: "acoustics",
                label: "Acoustics & light",
                intro: { title: "Quiet in an open office", text: "Panels between the places absorb conversations and calls." },
                detail: { title: "Light from the center", text: "An LED column lights all four places evenly." },
            },
            {
                slug: "power",
                label: "Power & network",
                intro: { title: "One connection for four", text: "A single supply line to the center block is enough." },
                detail: { title: "Everything in the middle", text: "Power strips with USB and a LAN hub are within reach of every place." },
            },
            {
                slug: "options",
                label: "Options per place",
                intro: { title: "Every place its own way", text: "Add a height adjustment or a drawer for one person or for all four." },
                status: "unpublished",
            },
        ],
        alternative: { id: "creative-bench", title: "One shared surface: Creative Bench" },
    },
    {
        id: "cornerflow-studio",
        name: "CornerFlow Studio",
        claim: "The L-shaped corner desk for several devices.",
        lead: "The monitors are on the main side. The second side keeps documents and the phone within reach.",
        facts: [
            { title: "L-shaped", text: "200 or 240 cm by 160 cm." },
            { title: "Raised monitors", text: "The monitor shelf keeps the area in front free." },
            { title: "From € 1,590", text: "Six-way power strip and whiteboard pad included." },
        ],
        subpages: [
            {
                slug: "sizes",
                label: "Sizes & materials",
                intro: { title: "Two sizes, three woods", text: "Lacquered maple, natural spruce or oiled oak on a wooden C-frame." },
                facts: [
                    { title: "200 × 160 cm", text: "For two monitors." },
                    { title: "240 × 160 cm", text: "With a longer main side." },
                ],
                download: "datasheet",
            },
            {
                slug: "storage",
                label: "Storage",
                intro: { title: "One to three containers", text: "They fit below either side, and can be added later." },
                detail: { title: "Whiteboard pad", text: "Write notes right on the second side." },
            },
            {
                slug: "care",
                label: "Assembly & care",
                intro: { title: "Left or right", text: "Decide during assembly on which side the corner is." },
                download: "assembly",
            },
        ],
        alternative: { id: "focus-one", title: "A straight desk: Focus One" },
    },
    {
        id: "creative-bench",
        name: "Creative Bench",
        claim: "The open workbench for one to four people.",
        lead: "Spread out mood boards, sketches and devices side by side. Magnetic accessories and mobile shelves move when the next task needs more space.",
        facts: [
            { title: "1 to 4 people", text: "180 × 90 or 240 × 120 cm." },
            { title: "Magnetic", text: "Holders for pens and notes stick where you need them." },
            { title: "From € 890", text: "Two mobile shelves included." },
        ],
        subpages: [
            {
                slug: "sizes",
                label: "Sizes & materials",
                intro: { title: "Two sizes, two frames", text: "Light bamboo, oiled oak or gray ash, on hairpin legs or the studio frame." },
                facts: [
                    { title: "180 × 90 cm", text: "For one or two people." },
                    { title: "240 × 120 cm", text: "For two to four people." },
                ],
                download: "datasheet",
            },
            {
                slug: "accessories",
                label: "Accessories",
                intro: { title: "Grows with the project", text: "Add casters, power strips at the sides or LED panels." },
                detail: { title: "Mobile shelves", text: "They take the material, and the surface is free again." },
            },
            {
                slug: "studios",
                label: "In use",
                intro: { title: "From studio to workshop", text: "Design studios, agencies and prototyping teams work at the Creative Bench." },
                detail: { title: "A bench for the whole team", text: "Four people build a model together, with everything in reach." },
            },
        ],
        // Still being prepared, so editors don't see it, nor its published subpages
        status: "unpublished",
        alternative: { id: "teamblock-4", title: "Four separate places: TeamBlock 4" },
    },
];

/** A folder per product, as the pages below "Products". */
export const productAssetFolders: LibraryFolder[] = [
    { id: "lib-products", name: "Products", parentId: null, modified: "2026-11-18" },
    ...products.map(({ id, name }) => ({ id: `lib-${id}`, name, parentId: "lib-products", modified: "2026-11-18" })),
];

export const productAssets: ScopeAsset[] = products.flatMap(({ id, name, subpages }) => {
    const folderId = `lib-${id}`;
    return [
        createLibraryAsset({ id: `${id}-room`, name: `${id}-room.jpg`, folderId, src: interiorImage, alt: `${name} in a room` }),
        createLibraryAsset({ id: `${id}-detail`, name: `${id}-detail.jpg`, folderId, src: interiorImage, alt: `${name} in detail` }),
        createLibraryAsset({ id: `${id}-datasheet`, name: `${id}-datasheet.pdf`, folderId }),
        ...(subpages.some(({ download }) => download === "assembly")
            ? [createLibraryAsset({ id: `${id}-assembly`, name: `${id}-assembly.pdf`, folderId })]
            : []),
    ];
});

function factColumns(id: string, name: string, facts: ProductText[]): ContentBlock {
    return { id, type: "columns", name, title: name, children: facts.map((fact, index) => ({ id: `${id}-${index + 1}`, type: "text", ...fact })) };
}

function getSubpage(product: Product, { slug, label, intro, facts, detail, download, status = "published" }: ProductSubpage): ContentPage {
    const id = `${product.id}-${slug}`;
    const blocks: ContentBlock[] = [{ id: `${id}-intro`, type: "text", name: "Introduction", ...intro }];
    if (facts) {
        blocks.push(factColumns(`${id}-facts`, "At a glance", facts));
    }
    if (detail) {
        blocks.push({ id: `${id}-image`, type: "imageText", ...detail, assetId: `${product.id}-detail` });
    }
    if (download) {
        const title = download === "datasheet" ? "Datasheet" : "Assembly instructions";
        blocks.push({ id: `${id}-download`, type: "download", title, assetId: `${product.id}-${download}` });
    }
    return { id, label, status, path: `/products/${product.id}/${slug}`, blocks };
}

function getProductPage(product: Product): ContentPage {
    const { id, name, claim, lead, facts, subpages, alternative, status = "published" } = product;
    return {
        id,
        label: name,
        status,
        path: `/products/${id}`,
        blocks: [
            { id: `${id}-stage`, type: "stage", title: name, text: claim, assetId: `${id}-room` },
            { id: `${id}-intro`, type: "text", name: "Introduction", title: "What it does", text: lead },
            factColumns(`${id}-facts`, "Key facts", facts),
            { id: `${id}-alternative`, type: "callToAction", name: "Alternative", title: alternative.title, linkPageId: alternative.id },
        ],
        children: subpages.map((subpage) => getSubpage(product, subpage)),
    };
}

/** The desks of the made-up Muster GmbH: a page per product, with its own subpages. */
export const productsPage: ContentPage = {
    id: "products",
    label: "Products",
    icon: <Icon name="folder" />,
    status: "published",
    path: "/products",
    edited: "2 hours ago",
    blocks: [
        {
            id: "products-intro",
            type: "text",
            name: "Introduction",
            title: "Desks by Muster GmbH",
            text: "For small rooms, large teams and everything in between.",
        },
        {
            id: "products-teasers",
            type: "teaserList",
            name: "All desks",
            title: "All desks",
            children: products
                .filter(({ status }) => status !== "unpublished")
                .map(({ id, name }) => ({ id: `products-teaser-${id}`, type: "teaser", title: name, assetId: `${id}-room` })),
        },
    ],
    children: products.map(getProductPage),
};
