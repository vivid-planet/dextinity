import { gql } from "@apollo/client";
import { useApolloClient, useQuery } from "@apollo/client/react";
import { Alert } from "@dextinity/admin";
import { Search } from "@dextinity/admin-icons";
import { InputBase, inputBaseClasses, LinearProgress, Link, Stack } from "@mui/material";
// eslint-disable-next-line no-restricted-imports -- the Dextinity Dialog always renders a title bar, the search input replaces it here
import Dialog from "@mui/material/Dialog";
import { styled } from "@mui/material/styles";
import { type KeyboardEvent, type RefObject, useId, useRef, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { useNavigate } from "react-router";
import { useDebounce } from "use-debounce";

import { useContentScope } from "../contentScope/Provider";
import { useEntityMetaConfig } from "../entities/entityMetaConfig";
import type { EntityMeta } from "../entities/types";
import type { GQLFullTextSearchDialogQuery, GQLFullTextSearchDialogQueryVariables } from "./FullTextSearchDialog.generated";
import { FullTextSearchKeyHints } from "./FullTextSearchKeyHints";
import { FullTextSearchMessage } from "./FullTextSearchMessage";
import { FullTextSearchResultGroup } from "./FullTextSearchResultGroup";
import { FullTextSearchResultItem, fullTextSearchResultItemFragment } from "./FullTextSearchResultItem";
import type { GQLFullTextSearchResultItemFragment } from "./FullTextSearchResultItem.generated";
import { type FullTextSearchTypeTab, FullTextSearchTypeTabs } from "./FullTextSearchTypeTabs";
import { useFullTextSearchTypeLabel } from "./useFullTextSearchTypeLabel";
import { useFullTextSearchTypes } from "./useFullTextSearchTypes";

const searchQuery = gql`
    query FullTextSearchDialog($search: String!, $scope: JSONObject, $types: [String!]) {
        myFullTextSearch(search: $search, scope: $scope, types: $types, limit: 20) {
            types {
                type
                count
            }
            nodes {
                ...FullTextSearchResultItem
            }
        }
    }
    ${fullTextSearchResultItemFragment}
`;

const minimumSearchLength = 2;
// The API rejects longer searches
const maximumSearchLength = 200;

interface ActiveResult {
    key: string;
    scrollIntoView: boolean;
}

function getResultKey(result: GQLFullTextSearchResultItemFragment) {
    return `${result.entityName}:${result.id}`;
}

interface FullTextSearchDialogProps {
    open: boolean;
    onClose: () => void;
}

export function FullTextSearchDialog({ open, onClose }: FullTextSearchDialogProps) {
    const intl = useIntl();
    const inputRef = useRef<HTMLInputElement>(null);

    return (
        <SearchDialog
            open={open}
            onClose={onClose}
            maxWidth={false}
            fullWidth
            slotProps={{
                paper: { "aria-label": intl.formatMessage({ id: "dextinity.fullTextSearch.searchLabel", defaultMessage: "Search" }) },
                // The focus trap moves the focus away from the autofocused input when its effect runs twice (React Strict Mode)
                transition: { onEntered: () => inputRef.current?.focus() },
            }}
        >
            <FullTextSearchDialogContent inputRef={inputRef} onClose={onClose} />
        </SearchDialog>
    );
}

interface FullTextSearchDialogContentProps {
    inputRef: RefObject<HTMLInputElement | null>;
    onClose: () => void;
}

function FullTextSearchDialogContent({ inputRef, onClose }: FullTextSearchDialogContentProps) {
    const intl = useIntl();
    const navigate = useNavigate();
    const apolloClient = useApolloClient();
    const contentScope = useContentScope();
    const entityMetaConfig = useEntityMetaConfig();
    const getTypeLabel = useFullTextSearchTypeLabel();
    const { types = [], error: typesError } = useFullTextSearchTypes();

    const [search, setSearch] = useState("");
    const [activeType, setActiveType] = useState<string>();
    const [activeResult, setActiveResult] = useState<ActiveResult | null>(null);
    const listboxId = useId();

    const [debouncedSearch] = useDebounce(search.trim(), 250);
    const hasSearch = search.trim().length >= minimumSearchLength;

    const { data, previousData, loading, error } = useQuery<GQLFullTextSearchDialogQuery, GQLFullTextSearchDialogQueryVariables>(searchQuery, {
        variables: { search: debouncedSearch, scope: contentScope.scope, types: activeType ? [activeType] : undefined },
        skip: debouncedSearch.length < minimumSearchLength,
        // Each search returns its own highlights for the same entity, which the normalized cache would overwrite
        fetchPolicy: "no-cache",
    });

    const results = hasSearch ? (data ?? previousData)?.myFullTextSearch : undefined;
    const isSearchPending = loading || debouncedSearch !== search.trim();

    const resultGroups = results && !error && !typesError ? groupByType(results.nodes) : [];
    const options = resultGroups.flatMap((group) => group.nodes);
    const isListboxShown = options.length > 0;
    // The results shown while the next search is loading belong to the previous search, so none of them can be selected
    const activeIndex = activeResult && !isSearchPending ? options.findIndex((result) => getResultKey(result) === activeResult.key) : -1;
    const getOptionId = (index: number) => `${listboxId}-option-${index}`;

    const changeSearch = (value: string) => {
        setSearch(value);
        setActiveResult(null);
    };

    const changeActiveType = (type: string | undefined) => {
        setActiveType(type);
        setActiveResult(null);
    };

    const clearSearch = () => {
        changeSearch("");
        inputRef.current?.focus();
    };

    const moveActiveResult = (step: 1 | -1) => {
        const nextIndex = activeIndex === -1 ? (step === 1 ? 0 : options.length - 1) : (activeIndex + step + options.length) % options.length;
        setActiveResult({ key: getResultKey(options[nextIndex]), scrollIntoView: true });
    };

    const handleKeyDown = (event: KeyboardEvent) => {
        // Escape closes the dialog only when there's no search to clear. During an IME composition, it cancels the composition.
        if (event.key === "Escape" && search.length > 0 && !event.nativeEvent.isComposing) {
            event.stopPropagation();
            clearSearch();
        }
    };

    const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        // Safari reports the key that confirms an IME composition only through the key code
        if (event.nativeEvent.isComposing || event.keyCode === 229) {
            return;
        }

        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            if (!isSearchPending && options.length > 0) {
                moveActiveResult(event.key === "ArrowDown" ? 1 : -1);
            }
        } else if (event.key === "Enter" && activeIndex !== -1) {
            event.preventDefault();
            navigateToResult(options[activeIndex]);
        }
    };

    const navigateToResult = async (result: GQLFullTextSearchResultItemFragment) => {
        const entity = entityMetaConfig[result.entityName] as EntityMeta | undefined;
        if (!entity) {
            return;
        }

        try {
            const path = await entity.resolvePath({ apolloClient, id: result.id });
            onClose();
            navigate(contentScope.match.url + path);
        } catch (error) {
            console.error(`Failed to resolve the path of ${result.entityName} ${result.id}`, error);
        }
    };

    const tabs: FullTextSearchTypeTab[] = types.map(({ type, entityName }) => ({
        type,
        entityName,
        count: results ? (results.types.find((typeCount) => typeCount.type === type)?.count ?? 0) : undefined,
    }));
    const totalCount = results ? results.types.reduce((sum, { count }) => sum + count, 0) : undefined;

    const renderBody = () => {
        if (!hasSearch) {
            return (
                <FullTextSearchMessage
                    title={<FormattedMessage id="dextinity.fullTextSearch.startTyping" defaultMessage="Start typing to search" />}
                    hint={
                        <FormattedMessage
                            id="dextinity.fullTextSearch.prefixMatchHint"
                            defaultMessage="The last word also matches the beginning of a word."
                        />
                    }
                />
            );
        }

        if (error || typesError) {
            return (
                <StatusContainer>
                    <Alert severity="error">
                        <FormattedMessage id="dextinity.fullTextSearch.error" defaultMessage="The search failed. Please try again." />
                    </Alert>
                </StatusContainer>
            );
        }

        if (!results) {
            return null;
        }

        if (results.nodes.length === 0) {
            return (
                <FullTextSearchMessage
                    title={
                        <FormattedMessage
                            id="dextinity.fullTextSearch.noResultsFor"
                            defaultMessage="No results for “{search}”"
                            values={{ search: <strong key="search">{search.trim()}</strong> }}
                        />
                    }
                    hint={
                        <FormattedMessage
                            id="dextinity.fullTextSearch.noResultsHint"
                            defaultMessage="Check the spelling or try a shorter search term."
                        />
                    }
                />
            );
        }

        return (
            <ResultsContainer>
                <div
                    id={listboxId}
                    role="listbox"
                    aria-label={intl.formatMessage({ id: "dextinity.fullTextSearch.resultsLabel", defaultMessage: "Search results" })}
                >
                    {resultGroups.map((group) => (
                        <FullTextSearchResultGroup
                            key={group.type}
                            label={getTypeLabel(group.nodes[0])}
                            count={results.types.find(({ type }) => type === group.type)?.count ?? group.nodes.length}
                        >
                            {group.nodes.map((result) => {
                                const resultKey = getResultKey(result);
                                const index = options.indexOf(result);
                                return (
                                    <FullTextSearchResultItem
                                        key={resultKey}
                                        id={getOptionId(index)}
                                        result={result}
                                        linkable={entityMetaConfig[result.entityName] !== undefined}
                                        active={index === activeIndex}
                                        scrollIntoViewWhenActive={activeResult?.scrollIntoView}
                                        onClick={() => navigateToResult(result)}
                                        onHover={() => {
                                            if (index !== activeIndex) {
                                                setActiveResult({ key: resultKey, scrollIntoView: false });
                                            }
                                        }}
                                    />
                                );
                            })}
                        </FullTextSearchResultGroup>
                    ))}
                </div>
            </ResultsContainer>
        );
    };

    return (
        <Root onKeyDown={handleKeyDown}>
            <SearchRow direction="row" spacing={3}>
                <Search fontSize="large" />
                <SearchInput
                    inputRef={inputRef}
                    autoFocus
                    fullWidth
                    value={search}
                    onChange={(event) => changeSearch(event.target.value)}
                    onKeyDown={handleInputKeyDown}
                    placeholder={intl.formatMessage({ id: "dextinity.fullTextSearch.placeholder", defaultMessage: "Search…" })}
                    autoComplete="off"
                    inputProps={{
                        "aria-label": intl.formatMessage({ id: "dextinity.fullTextSearch.searchLabel", defaultMessage: "Search" }),
                        maxLength: maximumSearchLength,
                        role: "combobox",
                        "aria-autocomplete": "list",
                        "aria-expanded": isListboxShown,
                        "aria-controls": isListboxShown ? listboxId : undefined,
                        "aria-activedescendant": activeIndex !== -1 ? getOptionId(activeIndex) : undefined,
                    }}
                />
                {search.length > 0 && (
                    <ClearButton component="button" type="button" variant="body1" color="text.primary" underline="always" onClick={clearSearch}>
                        <FormattedMessage id="dextinity.fullTextSearch.clear" defaultMessage="Clear" />
                    </ClearButton>
                )}
            </SearchRow>
            <FullTextSearchTypeTabs tabs={tabs} totalCount={totalCount} activeType={activeType} onChange={changeActiveType} />
            <Body>
                {hasSearch && isSearchPending && <LoadingBar />}
                {renderBody()}
            </Body>
            <FullTextSearchKeyHints hasSearch={search.length > 0} hasResults={isListboxShown} />
        </Root>
    );
}

// Groups keep the order of their best result, so the best matches stay on top
function groupByType(nodes: GQLFullTextSearchResultItemFragment[]) {
    const groups = new Map<string, GQLFullTextSearchResultItemFragment[]>();
    for (const node of nodes) {
        groups.set(node.type, [...(groups.get(node.type) ?? []), node]);
    }
    return Array.from(groups, ([type, nodes]) => ({ type, nodes }));
}

const SearchDialog = styled(Dialog)`
    .MuiDialog-container {
        align-items: flex-start;
    }

    .MuiDialog-paper {
        max-width: ${({ theme }) => theme.spacing(144)};
        margin: ${({ theme }) => theme.spacing(4, 2)};
        width: calc(100% - ${({ theme }) => theme.spacing(4)});
        max-height: calc(100% - ${({ theme }) => theme.spacing(8)});
        border-radius: ${({ theme }) => Number(theme.shape.borderRadius) * 8}px;

        ${({ theme }) => theme.breakpoints.up("sm")} {
            margin: ${({ theme }) => theme.spacing(18, 8, 8)};
            width: calc(100% - ${({ theme }) => theme.spacing(16)});
            max-height: calc(100% - ${({ theme }) => theme.spacing(24)});
        }
    }
`;

const Root = styled("div")`
    display: flex;
    flex-direction: column;
    min-height: 0;
    max-height: ${({ theme }) => theme.spacing(144)};
    overflow-x: hidden;
    /* On short screens, the minimum height of the body doesn't fit, so the whole dialog scrolls */
    overflow-y: auto;
`;

const SearchRow = styled(Stack)`
    flex-shrink: 0;
    align-items: center;
    padding: ${({ theme }) => theme.spacing(3, 4)};
    color: ${({ theme }) => theme.palette.text.secondary};
`;

const SearchInput = styled(InputBase)(({ theme }) => ({
    ...theme.typography.h3,
    fontWeight: theme.typography.fontWeightRegular,
    color: theme.palette.text.primary,
    border: "none",
    backgroundColor: "transparent",

    [`& .${inputBaseClasses.input}`]: {
        padding: 0,
        lineHeight: "inherit",
    },
}));

const ClearButton = styled(Link)`
    flex-shrink: 0;
` as typeof Link;

// The empty state and the no results state have the same height, so the dialog doesn't jump between them
const Body = styled("div")`
    position: relative;
    display: flex;
    flex-direction: column;
    flex-grow: 1;
    min-height: ${({ theme }) => theme.spacing(56)};
`;

const LoadingBar = styled(LinearProgress)`
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    z-index: 1;
    height: 2px;
`;

const ResultsContainer = styled("div")`
    flex-grow: 1;
    min-height: 0;
    overflow-y: auto;
`;

const StatusContainer = styled("div")`
    padding: ${({ theme }) => theme.spacing(4)};
`;
