"use client";

import { SvgUse } from "@src/common/helpers/SvgUse";
import Link from "next/link";
import { useIntl } from "react-intl";

import { PageLayout } from "../PageLayout";
import { DesktopMenu } from "./DesktopMenu";
import type { GQLHeaderFragment } from "./Header.fragment.generated";
import styles from "./Header.module.scss";
import { HeaderSearch } from "./HeaderSearch";
import { MobileMenu } from "./MobileMenu";

interface Props {
    header: GQLHeaderFragment;
}

export const Header = ({ header }: Props) => {
    const intl = useIntl();

    return (
        <header className={styles.header}>
            <PageLayout grid>
                <div className={styles.pageLayoutContent}>
                    <nav className={styles.root}>
                        <Link href="/" title={intl.formatMessage({ id: "header.logo.title", defaultMessage: "Dextinity Logo" })}>
                            <SvgUse href="/assets/dextinity-logo.svg#root" className={styles.logo} />
                        </Link>
                        <DesktopMenu menu={header} />
                        <div className={styles.actions}>
                            <HeaderSearch />
                            <MobileMenu menu={header} />
                        </div>
                    </nav>
                </div>
            </PageLayout>
        </header>
    );
};
