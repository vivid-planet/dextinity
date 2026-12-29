import { PrototypeApp } from "../PrototypeApp";
import { historyPrototype } from "../prototypes";
import { HistoryProvider, useHistory } from "./HistoryContext";
import { getHistoryPageLabel, historyNavGroups } from "./historyData";
import { HistoryOverview } from "./HistoryOverview";
import { ItemHistory } from "./ItemHistory";
import { ProductEditor } from "./ProductEditor";
import { ProductList } from "./ProductList";

function HistoryApp() {
    const { products, items } = useHistory();

    function renderPage(pageId: string) {
        const [section, id] = pageId.split("/");
        if (section === "products") {
            const product = products.find((candidate) => candidate.id === id);
            return product != null ? <ProductEditor product={product} /> : <ProductList />;
        }
        if (section === "history") {
            const item = items.find((candidate) => candidate.id === id);
            return item != null ? <ItemHistory item={item} /> : <HistoryOverview />;
        }
        return undefined;
    }

    // A published name changes the label of the product's pages
    function getPageLabel(pageId: string) {
        const [section, id] = pageId.split("/");
        const item = items.find((candidate) => candidate.id === id);
        if (item == null || getHistoryPageLabel(pageId) == null) {
            return getHistoryPageLabel(pageId);
        }
        return section === "history" ? `History of ${item.name}` : item.name;
    }

    // The catalog has no scopes, so the top bar shows no scope switcher
    return (
        <PrototypeApp
            prototype={historyPrototype}
            navGroups={historyNavGroups}
            renderPage={renderPage}
            getPageLabel={getPageLabel}
            scopeSwitcher={false}
        />
    );
}

/**
 * The history of changes in a product catalog: the overview of all changes, the history of one item, and the same history in a dialog
 * on top of the form.
 */
export function HistoryPrototype() {
    return (
        <HistoryProvider>
            <HistoryApp />
        </HistoryProvider>
    );
}
