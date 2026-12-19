"use client";
import { SvgUse } from "@src/common/helpers/SvgUse";
import { PageLayout } from "@src/layout/PageLayout";
import { useEscapeKeyPressed } from "@src/util/useEscapeKeyPressed";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { useIntl } from "react-intl";

import styles from "./HeaderSearch.module.scss";
import { SearchField } from "./SearchField";

export const HeaderSearch = () => {
    const intl = useIntl();
    const pathname = usePathname();
    const toggleButtonRef = useRef<HTMLButtonElement>(null);

    const [isOpen, setIsOpen] = useState(false);
    const [previousPathname, setPreviousPathname] = useState(pathname);

    // The layout keeps the header mounted across pages, so the search has to close on navigation.
    if (pathname !== previousPathname) {
        setPreviousPathname(pathname);
        setIsOpen(false);
    }

    const close = () => setIsOpen(false);

    useEscapeKeyPressed(() => {
        if (isOpen) {
            close();
            toggleButtonRef.current?.focus();
        }
    });

    return (
        <div className={styles.root}>
            <button
                ref={toggleButtonRef}
                type="button"
                className={styles.toggleButton}
                aria-label={
                    isOpen
                        ? intl.formatMessage({ id: "header.search.close", defaultMessage: "Close search" })
                        : intl.formatMessage({ id: "header.search.open", defaultMessage: "Open search" })
                }
                aria-expanded={isOpen}
                onClick={() => setIsOpen(!isOpen)}
            >
                <SvgUse href={isOpen ? "/assets/icons/menu-open.svg#root" : "/assets/icons/search.svg#root"} width={24} height={24} />
            </button>
            {isOpen && (
                <div className={styles.panel}>
                    <PageLayout grid>
                        <div className={styles.pageLayoutContent}>
                            <SearchField autoFocus onResultClick={close} />
                        </div>
                    </PageLayout>
                </div>
            )}
        </div>
    );
};
