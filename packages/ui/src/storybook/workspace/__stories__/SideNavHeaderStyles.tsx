import { useState } from "react";

import { AppShellContext } from "../../../components/appShell/appShellContext";
import { sideNavGroups } from "../../../components/sideNav/__stories__/sideNavStoryData";
import { getSideNavAncestorIds, SideNav, type SideNavProps } from "../../../components/sideNav/SideNav";
import { ProductLogo, ProductSign } from "../../ProductLogo";
import styles from "./SideNavHeaderStyles.module.scss";

function ProductLineLogo() {
    return (
        <span className={styles.productLine}>
            <span className={styles.productLineLogo}>
                <ProductLogo />
            </span>
            <span className={styles.productLineName}>AI Hub</span>
        </span>
    );
}

function CustomerLogo() {
    return (
        <span className={styles.customerLogo}>
            <svg viewBox="0 0 40 26" aria-hidden className={styles.customerMark}>
                <path d="M0 26 13 8l6 8 6-6 15 16z" fill="currentColor" />
                <circle cx="29" cy="4" r="3.5" fill="currentColor" />
            </svg>
            Alpenmilch KI
        </span>
    );
}

function PartnerLogo() {
    return (
        <span className={styles.partnerLogo}>
            <svg viewBox="0 0 16 16" aria-hidden className={styles.partnerMark}>
                <rect x="0" y="0" width="7" height="7" rx="2" fill="#e8743b" />
                <rect x="9" y="0" width="7" height="7" rx="3.5" fill="#f0a35e" />
                <rect x="0" y="9" width="7" height="7" rx="3.5" fill="#f0a35e" />
                <rect x="9" y="9" width="7" height="7" rx="2" fill="#e8743b" />
            </svg>
            pixelwerk
        </span>
    );
}

function ManagedBy() {
    return (
        <span className={styles.managedBy}>
            managed by <PartnerLogo />
        </span>
    );
}

interface Variant {
    id: string;
    name: string;
    description: string;
    className?: string;
    header: Pick<SideNavProps, "logo" | "title" | "subtitle">;
}

interface VariantGroup {
    name: string;
    description: string;
    variants: Variant[];
}

const variantGroups: VariantGroup[] = [
    {
        name: "Logo",
        description: "The product logo names the app; nothing else in the header.",
        variants: [{ id: "logo", name: "Current", description: "The logo alone on the header's fill.", header: { logo: <ProductLogo /> } }],
    },
    {
        name: "Logo, application name, and short text",
        description: "A project's own app on Dextinity: the app name and a short line, e.g. tenant and environment.",
        variants: [
            {
                id: "stacked",
                name: "Stacked",
                description: "What `title` and `subtitle` do today: logo, then the app name large, the short text below.",
                header: { logo: <ProductLogo />, title: "Careers", subtitle: "Example Ltd · Production" },
            },
            {
                id: "row",
                className: styles.row,
                name: "Sign and name in a row",
                description: "The sign next to app name and short text; the header gets lower and leaves the entries more room.",
                header: { logo: <ProductSign />, title: "Careers", subtitle: "Example Ltd · Production" },
            },
            {
                id: "tag",
                className: styles.tag,
                name: "Short text as a tag",
                description: "The short text as a small tag below the app name, so it reads as context rather than as a second title.",
                header: { logo: <ProductLogo />, title: "Careers", subtitle: "Example Ltd · Production" },
            },
        ],
    },
    {
        name: "Product logo, customer logo, and managed by",
        description: "A Dextinity product run for a customer by a partner agency: whose instance it is, and who looks after it.",
        variants: [
            {
                id: "customerBelow",
                className: styles.customer,
                name: "Customer below a line",
                description: "The product logo on top, then a line, the customer's logo, and the partner small below it.",
                header: {
                    logo: (
                        <span className={styles.customerBelow}>
                            <ProductLineLogo />
                            <span className={styles.customerBlock}>
                                <CustomerLogo />
                                <ManagedBy />
                            </span>
                        </span>
                    ),
                },
            },
            {
                id: "customerCard",
                className: styles.customer,
                name: "Customer card",
                description: "Customer and partner in an inset card below the product logo, set off like a workspace.",
                header: {
                    logo: (
                        <span className={styles.customerBelow}>
                            <ProductLineLogo />
                            <span className={styles.customerCard}>
                                <CustomerLogo />
                                <ManagedBy />
                            </span>
                        </span>
                    ),
                },
            },
            {
                id: "customerFirst",
                className: styles.customer,
                name: "Customer first",
                description: "The customer's logo leads, the partner beside it; the product logo moves small below, as the platform.",
                header: {
                    logo: (
                        <span className={styles.customerBelow}>
                            <span className={styles.customerFirst}>
                                <CustomerLogo />
                                <ManagedBy />
                            </span>
                            <span className={styles.poweredBy}>
                                <span className={styles.poweredByLogo}>
                                    <ProductLogo />
                                </span>
                                AI Hub
                            </span>
                        </span>
                    ),
                },
            },
        ],
    },
];

function NavPreview({ variant, collapsed }: { variant: Variant; collapsed: boolean }) {
    const [currentId, setCurrentId] = useState("job-ads");
    const [expandedIds, setExpandedIds] = useState(getSideNavAncestorIds(sideNavGroups, "job-ads"));
    return (
        <SideNav
            className={variant.className}
            {...variant.header}
            logoMark={<ProductSign />}
            groups={sideNavGroups}
            currentId={currentId}
            expandedIds={expandedIds}
            onExpandedIdsChange={setExpandedIds}
            onNavigate={(item, event) => {
                event.preventDefault();
                setCurrentId(item.id);
            }}
            collapsed={collapsed}
        />
    );
}

/**
 * Proposals for the header of `SideNav`, by what it has to show, expanded and collapsed. The customer variants put their content into
 * `logo` for now; built for real, they'd need props of their own.
 */
export function SideNavHeaderStyles() {
    const [withEnvironment, setWithEnvironment] = useState(false);
    return (
        <AppShellContext.Provider value={{ navCollapsed: false, environment: withEnvironment ? { label: "Staging", color: "warning" } : undefined }}>
            <div className={styles.page}>
                <label className={styles.toggle}>
                    <input type="checkbox" checked={withEnvironment} onChange={(event) => setWithEnvironment(event.target.checked)} />
                    Show the environment label
                </label>
                {variantGroups.map((group) => (
                    <section key={group.name} className={styles.group}>
                        <div>
                            <h2 className={styles.groupName}>{group.name}</h2>
                            <p className={styles.description}>{group.description}</p>
                        </div>
                        <div className={styles.grid}>
                            {group.variants.map((variant) => (
                                <div key={variant.id} className={styles.variant}>
                                    <div>
                                        <h3 className={styles.name}>{variant.name}</h3>
                                        <p className={styles.description}>{variant.description}</p>
                                    </div>
                                    <div className={styles.navs}>
                                        <NavPreview variant={variant} collapsed={false} />
                                        <NavPreview variant={variant} collapsed />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                ))}
            </div>
        </AppShellContext.Provider>
    );
}
