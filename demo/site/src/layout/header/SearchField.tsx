"use client";
import { gql } from "@dextinity/site-nextjs";
import { Typography } from "@src/common/components/Typography";
import { SvgUse } from "@src/common/helpers/SvgUse";
import { createGraphQLFetch } from "@src/util/graphQLClient";
import { useSiteConfig } from "@src/util/SiteConfigProvider";
import clsx from "clsx";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";

import type { GQLSiteFullTextSearchQuery, GQLSiteFullTextSearchQueryVariables } from "./SearchField.generated";
import styles from "./SearchField.module.scss";

const siteFullTextSearchQuery = gql`
    query SiteFullTextSearch($search: String!, $scope: JSONObject!) {
        siteFullTextSearch(search: $search, scope: $scope, limit: 10) {
            nodes {
                id
                entityName
                name
                secondaryInformation
            }
            totalCount
        }
    }
`;

type SearchResult = GQLSiteFullTextSearchQuery["siteFullTextSearch"]["nodes"][number];

function createSearchResultUrl(result: SearchResult, language: string): string | undefined {
    if (!result.secondaryInformation) {
        return undefined;
    }
    if (result.entityName === "PageTreeNode") {
        return result.secondaryInformation === "home" ? `/${language}` : `/${language}/${result.secondaryInformation}`;
    }
    if (result.entityName === "News") {
        return `/${language}/news/${result.secondaryInformation}`;
    }
    return undefined;
}

interface Props {
    autoFocus?: boolean;
    onResultClick?: () => void;
}

export const SearchField = ({ autoFocus = false, onResultClick }: Props) => {
    const intl = useIntl();
    const { scope } = useSiteConfig();
    const params = useParams<{ language: string }>();
    const language = params?.language ?? scope.languages[0];
    const resultsId = useId();

    const [query, setQuery] = useState("");
    const [results, setResults] = useState<SearchResult[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const [hasError, setHasError] = useState(false);

    const search = query.trim();

    useEffect(() => {
        if (search.length === 0) {
            setResults([]);
            setTotalCount(0);
            setIsLoading(false);
            setHasError(false);
            return;
        }

        let isCurrent = true;
        setIsLoading(true);

        const timeout = setTimeout(async () => {
            try {
                const graphQLFetch = createGraphQLFetch();
                const { siteFullTextSearch } = await graphQLFetch<GQLSiteFullTextSearchQuery, GQLSiteFullTextSearchQueryVariables>(
                    siteFullTextSearchQuery,
                    {
                        search,
                        scope: { domain: scope.domain, language },
                    },
                );
                if (isCurrent) {
                    setResults(siteFullTextSearch.nodes);
                    setTotalCount(siteFullTextSearch.totalCount);
                    setHasError(false);
                }
            } catch {
                if (isCurrent) {
                    setResults([]);
                    setTotalCount(0);
                    setHasError(true);
                }
            } finally {
                if (isCurrent) {
                    setIsLoading(false);
                }
            }
        }, 300);

        return () => {
            isCurrent = false;
            clearTimeout(timeout);
        };
    }, [search, scope.domain, language]);

    const handleResultClick = () => {
        setQuery("");
        onResultClick?.();
    };

    return (
        <>
            <form role="search" className={styles.form} onSubmit={(event) => event.preventDefault()}>
                <SvgUse href="/assets/icons/search.svg#root" width={20} height={20} className={styles.inputIcon} />
                <input
                    type="search"
                    className={styles.input}
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={intl.formatMessage({ id: "header.search.placeholder", defaultMessage: "Search…" })}
                    aria-label={intl.formatMessage({ id: "header.search.label", defaultMessage: "Search" })}
                    aria-controls={resultsId}
                    autoFocus={autoFocus}
                />
            </form>
            <div id={resultsId} className={styles.results} aria-live="polite" aria-busy={isLoading}>
                {search.length > 0 && !isLoading && hasError && (
                    <Typography variant="paragraph200" className={styles.message}>
                        <FormattedMessage id="header.search.error" defaultMessage="The search failed. Please try again." />
                    </Typography>
                )}
                {search.length > 0 && !isLoading && !hasError && totalCount === 0 && (
                    <Typography variant="paragraph200" className={styles.message}>
                        <FormattedMessage id="header.search.noResults" defaultMessage="No results for “{search}”" values={{ search }} />
                    </Typography>
                )}
                {results.length > 0 && (
                    <>
                        <Typography variant="paragraph200" className={styles.message}>
                            <FormattedMessage
                                id="header.search.resultCount"
                                defaultMessage="{totalCount, plural, one {# result} other {# results}}"
                                values={{ totalCount }}
                            />
                        </Typography>
                        <ul className={clsx(styles.resultList, isLoading && styles["resultList--loading"])}>
                            {results.map((result) => {
                                const url = createSearchResultUrl(result, language);
                                if (!url) {
                                    return null;
                                }
                                return (
                                    <li key={`${result.entityName}-${result.id}`}>
                                        <Link href={url} className={styles.resultLink} onClick={handleResultClick}>
                                            <Typography as="span" variant="eyebrow450" className={styles.resultType}>
                                                {result.entityName === "News" ? (
                                                    <FormattedMessage id="header.search.resultType.news" defaultMessage="News" />
                                                ) : (
                                                    <FormattedMessage id="header.search.resultType.page" defaultMessage="Page" />
                                                )}
                                            </Typography>
                                            <Typography as="span" variant="paragraph300">
                                                {result.name}
                                            </Typography>
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </>
                )}
            </div>
        </>
    );
};
