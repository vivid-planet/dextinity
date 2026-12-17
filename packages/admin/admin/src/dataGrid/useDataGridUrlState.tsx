import type { DataGridProps, GridCallbackDetails, GridFilterModel, GridPaginationModel, GridSortDirection, GridSortModel } from "@mui/x-data-grid";
import { deepEqual } from "fast-equals";
import queryString from "query-string";
import { useCallback, useRef, useState } from "react";
import { useLocation } from "react-router";

import { useStableNavigate } from "../router/internal/useStableNavigate";

type UseDataGridUrlStateReturnValue = {
    filterModel: DataGridProps["filterModel"];
    onFilterModelChange: DataGridProps["onFilterModelChange"];

    paginationModel: NonNullable<DataGridProps["paginationModel"]>;
    onPaginationModelChange: DataGridProps["onPaginationModelChange"];

    sortModel: NonNullable<DataGridProps["sortModel"]>;
    onSortModelChange: DataGridProps["onSortModelChange"];
};

/**
 * Returns props for DataGrid that turns it into a controlled component that stores it's state as location params
 **/
export function useDataGridUrlState({
    queryParamsPrefix = "",
    pageSize: initialPageSize = 25,
    initialSort,
    initialFilter,
}: {
    queryParamsPrefix?: string;
    pageSize?: number;
    initialSort?: Array<{ field: string; sort: GridSortDirection }>;
    initialFilter?: GridFilterModel;
} = {}): UseDataGridUrlStateReturnValue {
    const navigate = useStableNavigate();
    const location = useLocation();

    // Navigating updates the location asynchronously, so a second change before the grid rendered the first one would
    // otherwise build the URL from the location without the first change and drop it.
    const searchRef = useRef({ location: location.search, latest: location.search });
    if (searchRef.current.location !== location.search) {
        searchRef.current = { location: location.search, latest: location.search };
    }

    const updateSearch = useCallback(
        (params: Record<string, unknown>) => {
            const searchString = queryString.stringify({ ...queryString.parse(searchRef.current.latest, { parseNumbers: true }), ...params });
            searchRef.current.latest = searchString ? `?${searchString}` : "";
            navigate(
                { pathname: location.pathname, search: searchString ? `?${searchString}` : "", hash: location.hash },
                { replace: true, state: location.state },
            );
        },
        [navigate, location],
    );

    // fallback states are used when query param in the Url is lost (e.g. when the user open an EditDialog that creates a new sub route)
    const [fallbackSort, setFallbackSort] = useState<GridSortModel | undefined>(undefined);
    const [fallbackFilter, setFallbackFilter] = useState<GridFilterModel | undefined>(undefined);
    const [fallbackPage, setFallbackPage] = useState<number | undefined>(undefined);
    const [fallbackPageSize, setFallbackPageSize] = useState<number | undefined>(undefined);

    const sortParamName = `${queryParamsPrefix}sort`;
    const filterParamName = `${queryParamsPrefix}filter`;
    const pageParamName = `${queryParamsPrefix}page`;
    const pageSizeParamName = `${queryParamsPrefix}pageSize`;

    const parsedSearch = queryString.parse(location.search, { parseNumbers: true });

    const page = (parsedSearch[pageParamName] as number) ?? fallbackPage ?? 0;

    const pageSize = (parsedSearch[pageSizeParamName] as number) ?? fallbackPageSize ?? initialPageSize;

    const onPaginationModelChange = useCallback(
        (model: GridPaginationModel, details: GridCallbackDetails) => {
            updateSearch({ [pageParamName]: model.page, [pageSizeParamName]: model.pageSize });
            setFallbackPage(model.page);
            setFallbackPageSize(model.pageSize);
        },
        [updateSearch, pageParamName, pageSizeParamName],
    );

    const sortModel = useDeepEqualMemo(
        (!parsedSearch[sortParamName]
            ? undefined
            : !Array.isArray(parsedSearch[sortParamName])
              ? parsedSearch[sortParamName] === "none"
                  ? []
                  : [parsedSearch[sortParamName] as string]
              : (parsedSearch[sortParamName] as string[])
        )?.map((i) => {
            const parts = i.split(":");
            return {
                field: parts[0],
                sort: parts[1] as GridSortDirection,
            };
        }) ??
            fallbackSort ??
            initialSort ??
            [],
    );

    const handleSortModelChange = useCallback(
        (sortModel: GridSortModel) => {
            const sort = sortModel.length > 0 ? sortModel.map((i) => `${i.field}:${i.sort}`) : ["none"];
            updateSearch({ [sortParamName]: sort });
            setFallbackSort(sortModel);
        },
        [updateSearch, sortParamName],
    );

    // Navigating updates the location asynchronously, so the grid renders with the previous filter first.
    // A new object for that filter would reset the value the user is typing in the filter panel.
    const filterModel: GridFilterModel = useDeepEqualMemo(
        parsedSearch[filterParamName] ? JSON.parse(parsedSearch[filterParamName] as string) : (fallbackFilter ?? initialFilter ?? { items: [] }),
    );
    const handleFilterChange = useCallback(
        (filterModel: GridFilterModel) => {
            updateSearch({ [filterParamName]: JSON.stringify(filterModel) });
            setFallbackFilter(filterModel);
        },
        [updateSearch, filterParamName],
    );

    return {
        filterModel: filterModel,
        onFilterModelChange: handleFilterChange,

        paginationModel: {
            pageSize,
            page,
        },
        onPaginationModelChange,

        sortModel,
        onSortModelChange: handleSortModelChange,
    };
}

function useDeepEqualMemo<T>(value: T): T {
    const ref = useRef(value);
    if (!deepEqual(ref.current, value)) {
        ref.current = value;
    }
    return ref.current;
}
