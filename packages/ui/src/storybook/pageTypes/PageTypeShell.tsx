import { type PropsWithChildren, type ReactNode, useState } from "react";

import { AiAssistantSwitch } from "../../components/aiAssistantSwitch/AiAssistantSwitch";
import { AppShell } from "../../components/appShell/AppShell";
import { ScopeSwitcher } from "../../components/scopeSwitcher/ScopeSwitcher";
import { sideNavGroups } from "../../components/sideNav/__stories__/sideNavStoryData";
import { getSideNavAncestorIds, SideNav } from "../../components/sideNav/SideNav";
import { SideNavHeader } from "../../components/sideNavHeader/SideNavHeader";
import { StoryInfoMenu, StoryScopeSwitcher } from "../../components/topBar/__stories__/topBarStoryParts";
import { TopBar } from "../../components/topBar/TopBar";
import { ProductLogo, ProductSign } from "../ProductLogo";
import { StoryAssistant } from "../StoryAssistant";
import styles from "./PageTypeShell.module.scss";
import { usePrototypeNavigation } from "./prototypeNavigation";
import { type PrototypeSession, usePrototypeSession } from "./prototypeSession";
import { ShellCommandPalette } from "./ShellCommandPalette";
import { ShellUserMenu } from "./ShellUserMenu";
import { useAccessibilitySettings } from "./useAccessibilitySettings";

function ShellNav({ initialCurrentId }: { initialCurrentId: string }) {
    const prototype = usePrototypeNavigation();
    const groups = prototype?.navGroups ?? sideNavGroups;
    const [currentId, setCurrentId] = useState(initialCurrentId);
    const [expandedIds, setExpandedIds] = useState(getSideNavAncestorIds(groups, initialCurrentId));
    return (
        <SideNav
            header={<SideNavHeader logo={<ProductLogo />} logoMark={<ProductSign />} />}
            groups={groups}
            currentId={currentId}
            expandedIds={expandedIds}
            onExpandedIdsChange={setExpandedIds}
            onNavigate={(item, event) => {
                event.preventDefault();
                // In a prototype, the page that opens brings its own shell, and a guard may keep the current page open
                if (prototype) {
                    prototype.navigate(item.id, "navigation");
                } else {
                    setCurrentId(item.id);
                }
            }}
        />
    );
}

function SessionScopeSwitcher({ scope: { replacesPage, onChange, ...scope } }: { scope: NonNullable<PrototypeSession["scope"]> }) {
    const prototype = usePrototypeNavigation();
    const [ownOpen, setOwnOpen] = useState(false);
    return (
        <ScopeSwitcher
            {...scope}
            onChange={(value) => {
                if (prototype?.confirmLeave != null && prototype.pageId != null && replacesPage?.(value, prototype.pageId)) {
                    prototype.confirmLeave(() => onChange(value));
                } else {
                    onChange(value);
                }
            }}
            open={prototype?.scopeSwitcherOpen ?? ownOpen}
            onOpenChange={prototype?.onScopeSwitcherOpenChange ?? setOwnOpen}
        />
    );
}

export interface PageTypeShellProps {
    /** The navigation item of the page, e.g. `job-ads`. */
    currentId: string;
    /** Content above the top bar's page, e.g. a dialog. */
    overlay?: ReactNode;
}

/**
 * A page type's live example: the page inside the app frame with navigation, top bar, scope, and the AI assistant.
 */
export function PageTypeShell({ currentId, overlay, children }: PropsWithChildren<PageTypeShellProps>) {
    const prototype = usePrototypeNavigation();
    const session = usePrototypeSession();
    useAccessibilitySettings();
    const [ownNavCollapsed, setOwnNavCollapsed] = useState(false);
    const navCollapsed = prototype?.navCollapsed ?? ownNavCollapsed;
    const setNavCollapsed = prototype?.onNavCollapsedChange ?? setOwnNavCollapsed;
    const [ownAssistantOpen, setOwnAssistantOpen] = useState(false);
    const assistantOpen = prototype?.assistantOpen ?? ownAssistantOpen;
    const setAssistantOpen = prototype?.onAssistantOpenChange ?? setOwnAssistantOpen;
    const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
    return (
        <>
            <AppShell
                nav={<ShellNav initialCurrentId={currentId} />}
                topBar={
                    <TopBar
                        onSearchClick={() => setCommandPaletteOpen(true)}
                        scope={session?.scope != null ? <SessionScopeSwitcher scope={session.scope} /> : <StoryScopeSwitcher />}
                        assistantSwitch={<AiAssistantSwitch />}
                        infoMenu={<StoryInfoMenu />}
                        userMenu={<ShellUserMenu key={`user-${session?.userName}`} />}
                    />
                }
                assistant={<StoryAssistant context={session?.assistant} onClose={() => setAssistantOpen(false)} />}
                assistantOpen={assistantOpen}
                onAssistantOpenChange={setAssistantOpen}
                navCollapsed={navCollapsed}
                onNavCollapsedChange={setNavCollapsed}
                disableKeyboardShortcuts
            >
                {session?.banner != null && <div className={styles.sessionBanner}>{session.banner}</div>}
                {children}
            </AppShell>
            <ShellCommandPalette
                open={commandPaletteOpen}
                onOpenChange={setCommandPaletteOpen}
                navGroups={prototype?.navGroups ?? []}
                onNavigate={(id) => prototype?.navigate(id, "navigation")}
                navCollapsed={navCollapsed}
                onNavCollapsedChange={setNavCollapsed}
                onAssistantOpen={() => setAssistantOpen(true)}
                disableGlobalKeyboardShortcut={prototype == null}
            />
            {overlay}
        </>
    );
}

/**
 * A numbered placeholder for one region of a page type's structure, as in the draft's wireframes.
 */
export function StructureRegion({
    number,
    label,
    variant = "plain",
    className,
}: {
    number: number;
    label: string;
    variant?: "plain" | "dashed" | "accent" | "warning";
    className?: string;
}) {
    return (
        <div className={[styles.region, className].filter(Boolean).join(" ")} data-variant={variant}>
            <span className={styles.regionNumber}>{number}</span>
            {label}
        </div>
    );
}

/**
 * The frame around a page type's wireframe.
 */
export function StructureFrame({ children }: PropsWithChildren) {
    return <div className={styles.frame}>{children}</div>;
}
