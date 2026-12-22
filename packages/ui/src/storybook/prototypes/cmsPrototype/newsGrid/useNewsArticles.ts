import { applyScenario, getCopyId, lengthen, useScenario } from "../../../scenario";
import { newsArticles } from "../cmsData";

/** The news of the current scenario, e.g. none, many, or with long titles. */
export function useNewsArticles() {
    const scenario = useScenario();
    const articles = applyScenario(newsArticles, scenario, {
        copy: (article, round) => ({ ...article, id: getCopyId(article.id, round), title: `${article.title} (${round + 1})` }),
        stretch: (article) => ({ ...article, title: lengthen(article.title), author: lengthen(article.author) }),
    });
    return { articles, scenario };
}
