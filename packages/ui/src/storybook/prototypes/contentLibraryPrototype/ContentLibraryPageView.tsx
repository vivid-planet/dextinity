import { type ReactNode, useState } from "react";

import { Banner } from "../../../components/banner/Banner";
import { Block } from "../../../components/blockList/Block";
import { BlockList } from "../../../components/blockList/BlockList";
import { EditLayout, type EditLayoutProps } from "../../../components/editLayout/EditLayout";
import { Icon } from "../../../components/icon/Icon";
import { IconButton } from "../../../components/iconButton/IconButton";
import { KeyValueList, type KeyValueListItem } from "../../../components/keyValueList/KeyValueList";
import { Menu } from "../../../components/menu/Menu";
import { MenuItem } from "../../../components/menu/MenuItem";
import { PageHeader } from "../../../components/pageHeader/PageHeader";
import { Panel } from "../../../components/panel/Panel";
import { SegmentedControl } from "../../../components/segmentedControl/SegmentedControl";
import { StatusIndicator } from "../../../components/statusIndicator/StatusIndicator";
import { PageTypeShell } from "../../pageTypes/PageTypeShell";
import cmsStyles from "../cmsPrototype/cmsPrototype.module.scss";
import { SampleSite } from "../cmsPrototype/SampleSite";
import { useContentLibrary } from "./ContentLibraryContext";
import { blockName, blockTypes, type ContentBlock, type ContentPage, findScope, libraryScopeId } from "./contentLibraryData";
import styles from "./contentLibraryPrototype.module.scss";
import { noWritableScopeReason, useCopyFlow } from "./CopyFlowContext";
import type { ScopeAsset } from "./scopeAssets";

type Pane = NonNullable<EditLayoutProps["pane"]>;

function BlockActionsMenu({ block, canCopy, onCopy }: { block: ContentBlock; canCopy: boolean; onCopy: () => void }) {
    const [open, setOpen] = useState(false);
    return (
        <Menu
            open={open}
            onOpenChange={setOpen}
            placement="bottom-end"
            trigger={
                <IconButton aria-label={`Actions of ${blockName(block)}`} variant="text" color="secondary" size="small">
                    <Icon name="more-horizontal" />
                </IconButton>
            }
        >
            <MenuItem
                label="Copy to…"
                icon={<Icon name="copy-right" />}
                disabled={!canCopy}
                disabledReason={noWritableScopeReason}
                onClick={onCopy}
            />
        </Menu>
    );
}

function blockFacts(block: ContentBlock, assets: ScopeAsset[], pageLabel: (id: string) => string | undefined, canEdit: boolean): KeyValueListItem[] {
    const facts: KeyValueListItem[] = [{ key: block.type === "callToAction" ? "Button label" : "Heading", value: block.title }];
    if (block.text != null) {
        facts.push({ key: "Text", value: block.text });
    }
    if (block.assetId !== undefined) {
        const asset = block.assetId != null ? assets.find((candidate) => candidate.id === block.assetId) : undefined;
        facts.push({
            key: "Asset",
            value: asset ? asset.name : <StatusIndicator status="warning">Missing – choose an asset</StatusIndicator>,
        });
    }
    if (block.linkPageId !== undefined) {
        const label = block.linkPageId != null ? pageLabel(block.linkPageId) : undefined;
        // Someone who can't edit the page can't fix the link, and doesn't see a linked page that isn't published
        facts.push({
            key: "Link",
            value: label ?? (!canEdit && block.linkPageId != null ? "Page not available" : undefined) ?? (
                <StatusIndicator status="warning">No link – choose a page</StatusIndicator>
            ),
        });
    }
    return facts;
}

interface BlockTreeProps {
    blocks: ContentBlock[];
    assets: ScopeAsset[];
    pageLabel: (id: string) => string | undefined;
    expandedIds: string[];
    onExpandedIdsChange: (ids: string[]) => void;
    highlightedBlockId: string | null;
    canEdit: boolean;
    /** Shows "Copy to…" on each block, in the library. */
    copy?: { canCopy: boolean; onCopy: (block: ContentBlock) => void };
}

function BlockTree({ blocks, assets, pageLabel, expandedIds, onExpandedIdsChange, highlightedBlockId, canEdit, copy }: BlockTreeProps) {
    return (
        <BlockList aria-label="Blocks">
            {blocks.map((block) => {
                const expanded = expandedIds.includes(block.id);
                return (
                    <Block
                        key={block.id}
                        title={blockName(block)}
                        summary={block.name != null ? blockTypes[block.type].label : block.title}
                        icon={<Icon name={blockTypes[block.type].icon} />}
                        visible
                        selected={highlightedBlockId === block.id}
                        expanded={expanded}
                        onExpandedChange={(nextExpanded) =>
                            onExpandedIdsChange(nextExpanded ? [...expandedIds, block.id] : expandedIds.filter((id) => id !== block.id))
                        }
                        actions={copy != null && <BlockActionsMenu block={block} canCopy={copy.canCopy} onCopy={() => copy.onCopy(block)} />}
                    >
                        <div className={styles.blockBody}>
                            <KeyValueList items={blockFacts(block, assets, pageLabel, canEdit)} />
                            {block.children != null && (
                                <BlockTree
                                    blocks={block.children}
                                    assets={assets}
                                    pageLabel={pageLabel}
                                    expandedIds={expandedIds}
                                    onExpandedIdsChange={onExpandedIdsChange}
                                    highlightedBlockId={highlightedBlockId}
                                    canEdit={canEdit}
                                    copy={copy}
                                />
                            )}
                        </div>
                    </Block>
                );
            })}
        </BlockList>
    );
}

function PreviewBlock({ block, assets }: { block: ContentBlock; assets: ScopeAsset[] }): ReactNode {
    const asset = block.assetId != null ? assets.find((candidate) => candidate.id === block.assetId) : undefined;
    const image = asset?.kind === "image" ? <img className={styles.previewImage} src={asset.src} alt="" /> : null;
    switch (block.type) {
        case "stage":
            return (
                <div className={styles.previewBlock}>
                    <h1>{block.title}</h1>
                    <p>{block.text}</p>
                </div>
            );
        case "columns":
        case "teaserList":
            return (
                <div className={styles.previewBlock}>
                    <h2>{block.title}</h2>
                    <div className={cmsStyles.siteTeasers}>
                        {(block.children ?? []).map((child) => (
                            <div key={child.id} className={cmsStyles.siteTeaser}>
                                <PreviewBlock block={child} assets={assets} />
                            </div>
                        ))}
                    </div>
                </div>
            );
        case "callToAction":
            return <span className={cmsStyles.siteButton}>{block.title}</span>;
        case "download":
        case "video":
            return (
                <p className={styles.previewBlock}>
                    <strong>{block.title}</strong> {asset ? `· ${asset.name}` : ""}
                </p>
            );
        default:
            return (
                <div className={styles.previewBlock}>
                    {image}
                    <h2>{block.title}</h2>
                    {block.text != null && <p>{block.text}</p>}
                </div>
            );
    }
}

// The sample site shows the stage's image above the content, as the website does
function stageImage(blocks: ContentBlock[], assets: ScopeAsset[]) {
    const stage = blocks.find((block) => block.type === "stage");
    return assets.find((asset) => asset.id === stage?.assetId)?.src;
}

function containingBlockIds(blocks: ContentBlock[], id: string | null): string[] {
    if (id == null) {
        return [];
    }
    for (const block of blocks) {
        if (block.id === id) {
            return [id];
        }
        const inner = containingBlockIds(block.children ?? [], id);
        if (inner.length > 0) {
            return [block.id, ...inner];
        }
    }
    return [];
}

/**
 * A page of the current scope with its blocks. In the library, editors view it and copy single blocks; only library admins edit it.
 */
export function ContentLibraryPageView({ page, trail }: { page: ContentPage; trail: ContentPage[] }) {
    const { scopeId, content, settings, highlightedBlockId } = useContentLibrary();
    const copyFlow = useCopyFlow();
    const [pane, setPane] = useState<Pane>("editor");
    const [expandedIds, setExpandedIds] = useState(() => containingBlockIds(page.blocks, highlightedBlockId));
    const isLibrary = scopeId === libraryScopeId;
    const canEdit = !isLibrary || settings.role === "libraryAdmin";
    const scopeContent = content[scopeId];
    const pageLabel = (id: string) => {
        const find = (pages: ContentPage[]): ContentPage | undefined =>
            pages.map((candidate) => (candidate.id === id ? candidate : find(candidate.children ?? []))).find((found) => found != null);
        return find(scopeContent.pages)?.label;
    };
    const copyPage = () => copyFlow.openCopyDialog({ kind: "pages", pages: [page] });

    return (
        <PageTypeShell currentId="page-tree">
            <EditLayout
                variant="page"
                header={
                    <PageHeader
                        variant="compact"
                        back={{ label: "Back to the page tree", href: "#page-tree" }}
                        eyebrow={[findScope(scopeId).label, ...trail.map((ancestor) => ancestor.label)].join(" · ")}
                        title={page.label}
                        status={canEdit ? <StatusIndicator status={page.status ?? "published"} /> : undefined}
                        subtitle={page.path}
                        secondaryActions={
                            isLibrary && canEdit
                                ? [{ label: "Copy to…", icon: <Icon name="copy-right" />, onClick: copyPage, disabled: !copyFlow.canCopy }]
                                : undefined
                        }
                        primaryAction={
                            canEdit
                                ? { label: "Save", icon: <Icon name="check" /> }
                                : {
                                      label: "Copy to…",
                                      icon: <Icon name="copy-right" />,
                                      onClick: copyPage,
                                      disabled: !copyFlow.canCopy,
                                      tooltip: copyFlow.canCopy ? undefined : noWritableScopeReason,
                                  }
                        }
                    />
                }
                preview={
                    <SampleSite
                        url={page.type === "link" ? page.path : `example.com${page.path}`}
                        image={stageImage(page.blocks, scopeContent.assets)}
                    >
                        {page.blocks.map((block) => (
                            <PreviewBlock key={block.id} block={block} assets={scopeContent.assets} />
                        ))}
                    </SampleSite>
                }
                pane={pane}
                paneSwitch={
                    <SegmentedControl
                        aria-label="View"
                        value={pane}
                        onChange={setPane}
                        options={[
                            { value: "preview", label: "Preview", icon: <Icon name="eye" /> },
                            { value: "editor", label: canEdit ? "Edit" : "Blocks", icon: <Icon name={canEdit ? "edit" : "blocks"} /> },
                        ]}
                    />
                }
            >
                <Panel title="Blocks" description={isLibrary && !canEdit ? "Copy a single block with its menu." : undefined}>
                    {page.type === "link" && (
                        <Banner color="info">{`This page leads to ${page.path}. Change the link in the page’s settings in the page tree.`}</Banner>
                    )}
                    <BlockTree
                        blocks={page.blocks}
                        assets={scopeContent.assets}
                        pageLabel={pageLabel}
                        expandedIds={expandedIds}
                        onExpandedIdsChange={setExpandedIds}
                        highlightedBlockId={highlightedBlockId}
                        canEdit={canEdit}
                        copy={
                            isLibrary
                                ? { canCopy: copyFlow.canCopy, onCopy: (block) => copyFlow.openCopyDialog({ kind: "block", block }) }
                                : undefined
                        }
                    />
                </Panel>
            </EditLayout>
        </PageTypeShell>
    );
}
