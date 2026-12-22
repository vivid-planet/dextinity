import { type ReactNode, useState } from "react";

import { Block } from "../../../components/blockList/Block";
import { BlockList } from "../../../components/blockList/BlockList";
import { Breadcrumbs } from "../../../components/breadcrumbs/Breadcrumbs";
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
import { Tooltip } from "../../../components/tooltip/Tooltip";
import { PageTypeShell } from "../../pageTypes/PageTypeShell";
import type { LibraryAsset } from "../cmsPrototype/assetLibrary/assetLibraryData";
import type { SitePage } from "../cmsPrototype/cmsData";
import cmsStyles from "../cmsPrototype/cmsPrototype.module.scss";
import { SampleSite } from "../cmsPrototype/SampleSite";
import { useContentLibrary } from "./ContentLibraryContext";
import { blockName, blockTypes, type ContentBlock, findPageInTree, findScope, libraryScopeId } from "./contentLibraryData";
import styles from "./contentLibraryPrototype.module.scss";
import { noWritableScopeReason, useCopyFlow } from "./useCopyFlow";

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
            <MenuItem label="Copy to…" icon={<Icon name="copy" />} disabled={!canCopy} disabledReason={noWritableScopeReason} onClick={onCopy} />
        </Menu>
    );
}

function blockFacts(block: ContentBlock, assets: LibraryAsset[], pageLabel: (id: string) => string | undefined): KeyValueListItem[] {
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
        facts.push({ key: "Link", value: label ?? <StatusIndicator status="warning">No link – choose a page</StatusIndicator> });
    }
    return facts;
}

/** The open block and the blocks it is in, outermost first; empty when the block isn't on the page. */
function findBlockPath(blocks: ContentBlock[], id: string | null): ContentBlock[] {
    if (id == null) {
        return [];
    }
    for (const block of blocks) {
        if (block.id === id) {
            return [block];
        }
        const inner = findBlockPath(block.children ?? [], id);
        if (inner.length > 0) {
            return [block, ...inner];
        }
    }
    return [];
}

function blockSummary(block: ContentBlock) {
    const type = blockTypes[block.type].label;
    if (block.children != null) {
        return `${type} · ${block.children.length} ${block.children.length === 1 ? "block" : "blocks"}`;
    }
    return block.name != null ? type : block.title;
}

interface BlockCopy {
    canCopy: boolean;
    onCopy: (block: ContentBlock) => void;
}

/** One level of blocks as cards; a click opens a block, as in the page editor. */
function BlockLevel({
    label,
    blocks,
    hoveredIds,
    onOpen,
    onHover,
    copy,
}: {
    label: string;
    blocks: ContentBlock[];
    hoveredIds: string[];
    onOpen: (id: string) => void;
    onHover: (id: string | null) => void;
    /** Shows "Copy to…" on each block, in the library. */
    copy?: BlockCopy;
}) {
    return (
        <BlockList aria-label={label}>
            {blocks.map((block) => (
                <Block
                    key={block.id}
                    className={styles.blockRow}
                    data-hovered={hoveredIds.includes(block.id) ? "" : undefined}
                    onMouseEnter={() => onHover(block.id)}
                    onMouseLeave={() => onHover(null)}
                    title={blockName(block)}
                    summary={blockSummary(block)}
                    icon={<Icon name={blockTypes[block.type].icon} />}
                    visible
                    onSelect={() => onOpen(block.id)}
                    actions={copy != null && <BlockActionsMenu block={block} canCopy={copy.canCopy} onCopy={() => copy.onCopy(block)} />}
                />
            ))}
        </BlockList>
    );
}

/** The row above the blocks that tells where the view is: up one level, and the breadcrumbs of the open block. */
function BlockNavigation({ openPath, onOpen }: { openPath: ContentBlock[]; onOpen: (id: string | null) => void }) {
    return (
        <div className={styles.navigator}>
            <Tooltip content="Up one level">
                <IconButton
                    variant="text"
                    color="secondary"
                    size="small"
                    aria-label="Up one level"
                    disabled={openPath.length === 0}
                    onClick={() => onOpen(openPath.at(-2)?.id ?? null)}
                >
                    <Icon name="arrow-up" />
                </IconButton>
            </Tooltip>
            <span className={styles.navigatorCrumbs}>
                <Breadcrumbs
                    separator="›"
                    maxItems={4}
                    labels={{ breadcrumbs: "Open block" }}
                    items={[
                        { label: "Page", onClick: () => onOpen(null) },
                        ...openPath.map((block) => ({ label: block.name ?? block.title, onClick: () => onOpen(block.id) })),
                    ]}
                />
            </span>
        </div>
    );
}

/**
 * The open block: its head as in the page editor – type, the previous and the next block, the menu at the end – then its content and its
 * nested blocks.
 */
function OpenBlock({
    block,
    siblings,
    assets,
    pageLabel,
    hoveredIds,
    onOpen,
    onHover,
    copy,
}: {
    block: ContentBlock;
    siblings: ContentBlock[];
    assets: LibraryAsset[];
    pageLabel: (id: string) => string | undefined;
    hoveredIds: string[];
    onOpen: (id: string) => void;
    onHover: (id: string | null) => void;
    copy?: BlockCopy;
}) {
    const index = siblings.findIndex((sibling) => sibling.id === block.id);
    const previous = siblings[index - 1];
    const next = siblings[index + 1];
    return (
        <div className={styles.blockBody}>
            <div className={styles.openBlockHead}>
                <span className={styles.openBlockIcon}>
                    <Icon name={blockTypes[block.type].icon} />
                </span>
                <span className={styles.openBlockName}>
                    <strong>{blockTypes[block.type].label}</strong>
                    <span className={styles.openBlockSummary}>{block.name ?? block.title}</span>
                </span>
                <span className={styles.openBlockActions}>
                    <span className={styles.siblingNavigation}>
                        <Tooltip content="Previous block">
                            <IconButton
                                variant="text"
                                color="secondary"
                                size="small"
                                aria-label="Previous block"
                                disabled={previous == null}
                                onClick={() => previous != null && onOpen(previous.id)}
                            >
                                <Icon name="chevron-up" />
                            </IconButton>
                        </Tooltip>
                        <Tooltip content="Next block">
                            <IconButton
                                variant="text"
                                color="secondary"
                                size="small"
                                aria-label="Next block"
                                disabled={next == null}
                                onClick={() => next != null && onOpen(next.id)}
                            >
                                <Icon name="chevron-down" />
                            </IconButton>
                        </Tooltip>
                    </span>
                    {copy != null && <BlockActionsMenu block={block} canCopy={copy.canCopy} onCopy={() => copy.onCopy(block)} />}
                </span>
            </div>
            <KeyValueList items={blockFacts(block, assets, pageLabel)} />
            {block.children != null && (
                <BlockLevel
                    label={`${blockName(block)}: Blocks`}
                    blocks={block.children}
                    hoveredIds={hoveredIds}
                    onOpen={onOpen}
                    onHover={onHover}
                    copy={copy}
                />
            )}
        </div>
    );
}

function PreviewBlockContent({
    block,
    assets,
    renderBlock,
}: {
    block: ContentBlock;
    assets: LibraryAsset[];
    /** Renders a nested block, with the marks of the editor. */
    renderBlock: (block: ContentBlock) => ReactNode;
}): ReactNode {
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
                                {renderBlock(child)}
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
function stageImage(blocks: ContentBlock[], assets: LibraryAsset[]) {
    const stage = blocks.find((block) => block.type === "stage");
    return assets.find((asset) => asset.id === stage?.assetId)?.src;
}

/**
 * A page of the current scope with its blocks, laid out as the page detail: the preview on the left, one level of blocks at a time on the
 * right. A click on a block, in the list or in the preview, opens it; the pointer marks it in both places. In the library, editors view the
 * page and copy single blocks; only library editors edit it.
 */
export function ContentLibraryPageView({ page, trail }: { page: SitePage; trail: SitePage[] }) {
    const { scopeId, content, settings, highlightedBlockId } = useContentLibrary();
    const copyFlow = useCopyFlow();
    const scopeContent = content[scopeId];
    const blocks = scopeContent.blocks[page.id] ?? [];
    const [pane, setPane] = useState<Pane>("editor");
    const [openId, setOpenId] = useState<string | null>(highlightedBlockId);
    const [hoveredId, setHoveredId] = useState<string | null>(null);
    const openPath = findBlockPath(blocks, openId);
    const openBlock = openPath.at(-1);
    const hoveredIds = findBlockPath(blocks, hoveredId).map((block) => block.id);
    const isLibrary = scopeId === libraryScopeId;
    const canEdit = !isLibrary || settings.role === "libraryEditor";
    const pageLabel = (id: string) => findPageInTree(scopeContent.pages, id)?.label;
    const copyPage = () => copyFlow.openCopyDialog({ kind: "pages", pages: [page] });
    const copy: BlockCopy | undefined = isLibrary
        ? { canCopy: copyFlow.canCopy, onCopy: (block) => copyFlow.openCopyDialog({ kind: "block", block }) }
        : undefined;
    const open = (id: string | null) => {
        setOpenId(id);
        // The card under the pointer goes away with the level, without a mouseleave
        setHoveredId(null);
        setPane("editor");
    };

    function renderPreviewBlock(block: ContentBlock) {
        return (
            <div
                key={block.id}
                className={styles.previewBlock}
                data-selected={openId === block.id ? "" : undefined}
                data-hovered={hoveredId === block.id ? "" : undefined}
                onClick={(event) => {
                    event.stopPropagation();
                    open(block.id);
                }}
                onMouseOver={(event) => {
                    event.stopPropagation();
                    setHoveredId(block.id);
                }}
                onMouseLeave={() => setHoveredId(null)}
            >
                <PreviewBlockContent block={block} assets={scopeContent.assets} renderBlock={renderPreviewBlock} />
            </div>
        );
    }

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
                        status={
                            <StatusIndicator status={page.status ?? "published"}>
                                {page.status === "unpublished" ? "Draft" : undefined}
                            </StatusIndicator>
                        }
                        subtitle={page.path}
                        secondaryActions={
                            isLibrary && canEdit
                                ? [{ label: "Copy to…", icon: <Icon name="copy" />, onClick: copyPage, disabled: !copyFlow.canCopy }]
                                : undefined
                        }
                        primaryAction={
                            canEdit
                                ? { label: "Save", icon: <Icon name="check" /> }
                                : {
                                      label: "Copy to…",
                                      icon: <Icon name="copy" />,
                                      onClick: copyPage,
                                      disabled: !copyFlow.canCopy,
                                      tooltip: copyFlow.canCopy ? undefined : noWritableScopeReason,
                                  }
                        }
                    />
                }
                preview={
                    <SampleSite url={`example.com${page.path}`} image={stageImage(blocks, scopeContent.assets)}>
                        {blocks.map(renderPreviewBlock)}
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
                    <div className={styles.blockLevel}>
                        <BlockNavigation openPath={openPath} onOpen={open} />
                        {openBlock == null ? (
                            <BlockLevel label="Blocks" blocks={blocks} hoveredIds={hoveredIds} onOpen={open} onHover={setHoveredId} copy={copy} />
                        ) : (
                            <OpenBlock
                                key={openBlock.id}
                                block={openBlock}
                                siblings={openPath.at(-2)?.children ?? blocks}
                                assets={scopeContent.assets}
                                pageLabel={pageLabel}
                                hoveredIds={hoveredIds}
                                onOpen={open}
                                onHover={setHoveredId}
                                copy={copy}
                            />
                        )}
                    </div>
                </Panel>
            </EditLayout>
        </PageTypeShell>
    );
}
