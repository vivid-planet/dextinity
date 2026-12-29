import { Fragment, type ReactNode, useEffect, useMemo, useRef, useState } from "react";

import { EmptyState } from "../../components/emptyState/EmptyState";
import { Icon } from "../../components/icon/Icon";
import type { SideNavGroup } from "../../components/sideNav/SideNav";
import { densitySetting } from "../density";
import { PageTypeShell } from "../pageTypes/PageTypeShell";
import { type LeaveGuard, PrototypeNavigationContext } from "../pageTypes/prototypeNavigation";
import { useTextLength } from "../textLength";
import type { Prototype } from "./prototypes";
import { addFlowEdge, createPrototypeManifest, type FlowEdgeKind, getPrototypeId, storePrototypeManifest } from "./workbenchStorage";

function PageNotInPrototype({ getPageLabel, designedPageIds, pageId }: { getPageLabel: PageLabelGetter; designedPageIds: string[]; pageId: string }) {
    return (
        <PageTypeShell currentId={pageId}>
            <EmptyState
                icon={<Icon name="window" />}
                title={`${getPageLabel(pageId)} isn't part of the prototype yet`}
                description={`The navigation works; this page has no design yet. Pages with a design: ${designedPageIds.map(getPageLabel).join(", ")}.`}
            />
        </PageTypeShell>
    );
}

interface PrototypeAppProps {
    prototype: Prototype;
    navGroups: SideNavGroup[];
    /** The page for an id the prototype knows, e.g. `news` or `news/spring-campaign`; `undefined` for an entry without a design. */
    renderPage: (pageId: string) => ReactNode;
    /** The label of a page, for pages that change while the prototype runs, e.g. pages added in it; without it, the prototype's. */
    getPageLabel?: PageLabelGetter;
    /** Whether the current user has access to a page; without it, to all of them. */
    canOpen?: (pageId: string) => boolean;
    /** Pages with the same key stay mounted between each other, e.g. the tabs of one page; without it, every page starts afresh. */
    getPageKey?: (pageId: string) => string;
}

type PageLabelGetter = (pageId: string) => string | undefined;

// A click shortly before the hash changes means the user followed a link on the page
const clickToHashChange = 1000;

// The page is the location's hash, so a reload keeps it and the browser's back button goes to the page before
function readPageId({ startPageId }: Prototype, getPageLabel: PageLabelGetter) {
    const id = decodeURIComponent(window.location.hash.slice(1));
    return getPageLabel(id) != null ? id : startPageId;
}

/**
 * A clickable prototype of an app: its navigation and links open the pages, which are kept in the location's hash.
 */
export function PrototypeApp({
    prototype,
    navGroups,
    renderPage,
    getPageLabel = prototype.getPageLabel,
    canOpen = () => true,
    getPageKey = (pageId) => pageId,
}: PrototypeAppProps) {
    const [pageId, setPageId] = useState(() => readPageId(prototype, getPageLabel));
    const getPageLabelRef = useRef(getPageLabel);
    getPageLabelRef.current = getPageLabel;
    const [navCollapsed, setNavCollapsed] = useState(false);
    const [assistantOpen, setAssistantOpen] = useState(false);
    const [scopeSwitcherOpen, setScopeSwitcherOpen] = useState(false);
    const density = densitySetting.useValue();
    useTextLength();
    const pageIdRef = useRef(pageId);
    const leaveGuardRef = useRef<LeaveGuard | null>(null);
    pageIdRef.current = pageId;
    const prototypeId = useMemo(() => getPrototypeId(window.location), []);
    // How the next page change was asked for, for the Workbench's flow map; a change neither asked for, e.g. the browser's back button,
    // isn't a way through the app
    const nextViaRef = useRef<{ via: FlowEdgeKind | null } | null>(null);
    const lastClickRef = useRef(-Infinity);

    // The Workbench lists the prototype's pages from what it stores
    useEffect(() => {
        storePrototypeManifest(createPrototypeManifest(prototypeId, prototype));
    }, [prototypeId, prototype]);

    useEffect(() => {
        const handleClick = () => {
            lastClickRef.current = performance.now();
        };
        document.addEventListener("click", handleClick, true);
        return () => document.removeEventListener("click", handleClick, true);
    }, []);

    useEffect(() => {
        const handleHashChange = () => {
            const nextPageId = readPageId(prototype, getPageLabelRef.current);
            const leaveGuard = leaveGuardRef.current;
            const via =
                nextViaRef.current?.via ??
                (nextViaRef.current == null && performance.now() - lastClickRef.current < clickToHashChange ? "link" : null);
            nextViaRef.current = null;
            if (leaveGuard != null && nextPageId !== pageIdRef.current) {
                // The hash already changed: show the current page again on top, keeping the destination's entry behind it for when
                // the guard lets the user leave
                window.history.pushState(null, "", `#${pageIdRef.current}`);
                leaveGuard(() => {
                    leaveGuardRef.current = null;
                    // The click that confirms leaving isn't how the page was opened
                    nextViaRef.current = { via };
                    window.history.back();
                });
                return;
            }
            leaveGuardRef.current = null;
            if (via != null) {
                addFlowEdge({ prototypeId, from: pageIdRef.current, to: nextPageId, kind: via });
            }
            setPageId(nextPageId);
        };
        window.addEventListener("hashchange", handleHashChange);
        return () => window.removeEventListener("hashchange", handleHashChange);
    }, [prototype, prototypeId]);

    // Storybook's preview sets `<base target="_parent">`, which would open a page's link in the window around the frame instead of
    // in the prototype. A click listener can't catch every link, as components may stop the click's propagation
    useEffect(() => {
        const base = document.querySelector("base");
        if (!base) {
            return;
        }
        const storybookTarget = base.getAttribute("target");
        base.target = "_self";
        return () => {
            if (storybookTarget == null) {
                base.removeAttribute("target");
            } else {
                base.target = storybookTarget;
            }
        };
    }, []);

    // The pages don't set the density themselves
    useEffect(() => {
        document.documentElement.dataset.dextinityDensity = density;
    }, [density]);

    const pageLabel = getPageLabel(pageId);
    useEffect(() => {
        document.title = `${pageLabel} · ${prototype.appName}`;
    }, [prototype, pageLabel]);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [pageId]);

    const page = renderPage(pageId);

    return (
        <PrototypeNavigationContext.Provider
            value={{
                pageId,
                navigate: (id, via = "link") => {
                    if (id !== pageIdRef.current) {
                        nextViaRef.current = { via };
                    }
                    window.location.hash = id;
                },
                navCollapsed,
                onNavCollapsedChange: setNavCollapsed,
                assistantOpen,
                onAssistantOpenChange: setAssistantOpen,
                scopeSwitcherOpen,
                onScopeSwitcherOpenChange: setScopeSwitcherOpen,
                navGroups,
                setLeaveGuard: (guard) => {
                    leaveGuardRef.current = guard;
                },
                confirmLeave: (leave) => {
                    const leaveAndEndGuard = () => {
                        leaveGuardRef.current = null;
                        leave();
                    };
                    if (leaveGuardRef.current != null) {
                        setScopeSwitcherOpen(false);
                        leaveGuardRef.current(leaveAndEndGuard);
                    } else {
                        leaveAndEndGuard();
                    }
                },
            }}
        >
            <Fragment key={getPageKey(pageId)}>
                {page ?? (
                    <PageNotInPrototype getPageLabel={getPageLabel} designedPageIds={prototype.designedPageIds.filter(canOpen)} pageId={pageId} />
                )}
            </Fragment>
        </PrototypeNavigationContext.Provider>
    );
}
