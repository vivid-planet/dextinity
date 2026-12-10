import { useState } from "react";

import { Button } from "../../../components/button/Button";
import { Chip } from "../../../components/chip/Chip";
import { EmptyState } from "../../../components/emptyState/EmptyState";
import { FilterBar } from "../../../components/filterBar/FilterBar";
import { FilterChip } from "../../../components/filterChip/FilterChip";
import { Icon } from "../../../components/icon/Icon";
import { ListLayout } from "../../../components/listLayout/ListLayout";
import { MenuItem } from "../../../components/menu/MenuItem";
import { PageHeader } from "../../../components/pageHeader/PageHeader";
import { Panel } from "../../../components/panel/Panel";
import { TableActionsCell } from "../../../components/table/TableActionsCell";
import { TableBody } from "../../../components/table/TableBody";
import { TableCell } from "../../../components/table/TableCell";
import { TableHeader } from "../../../components/table/TableHeader";
import { TableHeaderCell } from "../../../components/table/TableHeaderCell";
import { type TableColumnWidth, TableRoot } from "../../../components/table/TableRoot";
import { TableRow } from "../../../components/table/TableRow";
import { PageTypeShell } from "../../pageTypes/PageTypeShell";
import styles from "./cmsPrototype.module.scss";
import { type Redirect, useCmsSite } from "./CmsSiteContext";

const typeLabels: Record<Redirect["type"], string> = { automatic: "Automatic", manual: "Manual" };

const columnWidths: TableColumnWidth[] = [
    { minWidth: 160 },
    { minWidth: 160 },
    { width: 136 },
    { minWidth: 160 },
    { width: 136 },
    { width: "var(--dextinity-table-root-actions-column-width)" },
];

function RedirectActionsCell({ redirect, onDelete }: { redirect: Redirect; onDelete: () => void }) {
    const [open, setOpen] = useState(false);
    return (
        <TableActionsCell label={`Actions for the redirect from “${redirect.source}”`} open={open} onOpenChange={setOpen}>
            <MenuItem label="Delete" icon={<Icon name="trash" />} color="error" onClick={onDelete} />
        </TableActionsCell>
    );
}

/** The redirects of the scope, with the ones the page tree creates when pages move. */
export function CmsRedirects() {
    const { redirects, setRedirects } = useCmsSite();
    const [search, setSearch] = useState("");
    const [type, setType] = useState<Redirect["type"] | "all">("all");
    const matches = (redirect: Redirect) =>
        `${redirect.source} ${redirect.target}`.toLowerCase().includes(search.trim().toLowerCase()) && (type === "all" || redirect.type === type);
    const rows = redirects.filter(matches);

    return (
        <PageTypeShell currentId="redirects">
            <ListLayout
                header={
                    <PageHeader
                        eyebrow="Project"
                        title="Redirects"
                        subtitle={`${redirects.length} redirects in Austria · German`}
                        primaryAction={{ label: "New redirect", icon: <Icon name="plus" /> }}
                    />
                }
                toolbar={
                    <FilterBar
                        searchValue={search}
                        onSearchChange={setSearch}
                        labels={{ search: "Filter redirects", searchPlaceholder: "Filter by path" }}
                        resultCount={rows.length}
                    >
                        {(["all", "automatic", "manual"] as const).map((value) => (
                            <FilterChip
                                key={value}
                                selected={type === value}
                                onClick={() => setType(value)}
                                count={redirects.filter((redirect) => value === "all" || redirect.type === value).length}
                            >
                                {value === "all" ? "All" : typeLabels[value]}
                            </FilterChip>
                        ))}
                    </FilterBar>
                }
            >
                <Panel>
                    {rows.length > 0 ? (
                        <TableRoot aria-label="Redirects" columnWidths={columnWidths} hideSkipLink>
                            <TableHeader>
                                <TableHeaderCell>Source</TableHeaderCell>
                                <TableHeaderCell>Target</TableHeaderCell>
                                <TableHeaderCell>Type</TableHeaderCell>
                                <TableHeaderCell>Comment</TableHeaderCell>
                                <TableHeaderCell>Created</TableHeaderCell>
                                <TableHeaderCell aria-label="Actions">{null}</TableHeaderCell>
                            </TableHeader>
                            <TableBody>
                                {rows.map((redirect) => (
                                    <TableRow key={redirect.id}>
                                        <TableCell className={styles.mono}>{redirect.source}</TableCell>
                                        <TableCell className={styles.mono}>{redirect.target}</TableCell>
                                        <TableCell>
                                            <Chip size="small" color={redirect.type === "automatic" ? "info" : "secondary"}>
                                                {typeLabels[redirect.type]}
                                            </Chip>
                                        </TableCell>
                                        <TableCell>{redirect.comment}</TableCell>
                                        <TableCell>{redirect.created}</TableCell>
                                        <RedirectActionsCell
                                            redirect={redirect}
                                            onDelete={() => setRedirects((current) => current.filter((other) => other.id !== redirect.id))}
                                        />
                                    </TableRow>
                                ))}
                            </TableBody>
                        </TableRoot>
                    ) : (
                        <EmptyState
                            icon={<Icon name="search" />}
                            title="No matching redirects"
                            actions={
                                <Button
                                    variant="outlined"
                                    color="secondary"
                                    size="small"
                                    onClick={() => {
                                        setSearch("");
                                        setType("all");
                                    }}
                                >
                                    Clear filter
                                </Button>
                            }
                        />
                    )}
                </Panel>
            </ListLayout>
        </PageTypeShell>
    );
}
