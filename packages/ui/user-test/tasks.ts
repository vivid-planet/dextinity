import type { NewsArticle } from "../src/storybook/prototypes/cmsPrototype/cmsData";
import { currentUser, filterArticles, getSorts, initialViews, type NewsView, type ViewState } from "../src/storybook/prototypes/cmsPrototype/newsGrid/newsViews";

export interface GridState {
    articles: NewsArticle[];
    current: ViewState;
    views: NewsView[];
    openArticleId: string | null;
    statusChanges: Record<string, string>;
}
export interface Task {
    id: string;
    topic: string;
    text: string;
    start?: Partial<ViewState>;
    solved: (state: GridState) => boolean;
}

const shows = (state: GridState, view: Pick<ViewState, "filters" | "search">, wanted: (article: NewsArticle) => boolean) => {
    const ids = filterArticles(state.articles, view).map((article) => article.id).join();
    return ids !== "" && ids === state.articles.filter(wanted).map((article) => article.id).join();
};
const isRecent = (article: NewsArticle) => (Date.now() - new Date(article.date).getTime()) / 86_400_000 <= 90;
const view = (state: GridState, id: string) => state.views.find((candidate) => candidate.id === id);

export const tasks: Task[] = [
    {
        id: "search",
        topic: "Suche",
        text: "Zum Standort Graz gibt es einen Artikel. Finde ihn und öffne seine Vorschau.",
        solved: (state) => state.articles.find((article) => article.title.includes("Graz"))?.id === state.openArticleId,
    },
    {
        id: "combine",
        topic: "Mehrere Filter kombinieren",
        text: "Welche Artikel der Kategorie „Events“ von Lena Berger sind noch nicht veröffentlicht? Stell die Liste so ein, dass nur noch diese zu sehen sind.",
        solved: (state) => shows(state, state.current, (a) => a.category === "Events" && a.author === "Lena Berger" && a.status === "unpublished"),
    },
    {
        id: "multiple-values",
        topic: "Mehrere Werte in einem Filter",
        text: "Du bereitest einen Newsletter vor. Zeig alle Artikel der Kategorien „Press“ und „Product“ gemeinsam an, aber nur die aus den letzten 90 Tagen.",
        solved: (state) => shows(state, state.current, (a) => ["Press", "Product"].includes(a.category) && isRecent(a)),
    },
    {
        id: "change-filter",
        topic: "Filter ändern",
        text: "Die Liste zeigt gerade veröffentlichte „Press“-Artikel von Anna Klein. Du brauchst dieselbe Liste, aber für Lena Berger statt für Anna Klein.",
        start: {
            filters: [
                { fieldId: "category", values: ["Press"] },
                { fieldId: "author", values: ["Anna Klein"] },
                { fieldId: "status", values: ["published"] },
            ],
        },
        solved: (state) => shows(state, state.current, (a) => a.category === "Press" && a.author === "Lena Berger" && a.status === "published"),
    },
    {
        id: "sort",
        topic: "Mehrfach sortieren",
        text: "Sortiere die Liste nach Kategorie. Innerhalb jeder Kategorie sollen die ältesten Artikel zuerst kommen.",
        solved: ({ current }) => {
            const [first, second] = getSorts(current);
            return first.columnId === "category" && second?.columnId === "date" && second.direction === "ascending";
        },
    },
    {
        id: "columns",
        topic: "Spalten anpassen",
        text: "Wer einen Artikel geschrieben hat, ist dir gerade egal: Blende diese Spalte aus. Das Datum soll dafür ganz vorne stehen, noch vor dem Titel.",
        solved: ({ current }) => current.columnIds[0] === "date" && !current.columnIds.includes("author"),
    },
    {
        id: "save-view",
        topic: "View speichern",
        text: "Du prüfst jede Woche die noch nicht veröffentlichten Artikel der Kategorie „Product“. Sorge dafür, dass du genau diese Liste nächste Woche mit einem Klick wieder hast.",
        solved: (state) =>
            state.views.some(
                (candidate) =>
                    !initialViews.some((initial) => initial.id === candidate.id) &&
                    shows(state, candidate, (a) => a.category === "Product" && a.status === "unpublished"),
            ),
    },
    {
        id: "share-view",
        topic: "View teilen",
        text: "Vor einiger Zeit hast du die View „Press, last 90 days“ gespeichert. Bisher siehst nur du sie. Jetzt soll sie auch dein Redaktionsteam sehen, aber sonst niemand.",
        solved: (state) => view(state, "press-recent")?.visibility === "team",
    },
    {
        id: "update-view",
        topic: "Gespeicherte View ändern",
        text: "Deine View „My drafts“ zeigt deine unveröffentlichten Artikel. Sie soll ab jetzt immer auch deine archivierten Artikel zeigen.",
        solved: (state) => {
            const drafts = view(state, "my-drafts");
            return drafts != null && shows(state, drafts, (a) => a.author === currentUser && a.status !== "published");
        },
    },
    {
        id: "preview",
        topic: "Durchsehen und veröffentlichen",
        text: "Einer der noch nicht veröffentlichten „Events“-Artikel kündigt im Kurztext einen Termin am 12. März an. Schau die Artikel nacheinander an, ohne die Liste zu verlassen, und veröffentliche genau diesen.",
        solved: (state) => {
            const wanted = state.articles.find((article) => article.teaser.startsWith("12 March"));
            return wanted != null && JSON.stringify(state.statusChanges) === JSON.stringify({ [wanted.id]: "published" });
        },
    },
];
