import { File, Image, Link, News, PageTree, Tag } from "@dextinity/admin-icons";
import type { SvgIconProps } from "@mui/material";
import type { ComponentType, ReactNode } from "react";
import { FormattedMessage } from "react-intl";

interface EntityType {
    icon: ComponentType<SvgIconProps>;
    label: ReactNode;
    pluralLabel: ReactNode;
    searchPrefix: string;
}

const entityTypes: Record<string, EntityType> = {
    Page: {
        icon: PageTree,
        label: <FormattedMessage id="fullTextSearchPrototype.entity.page" defaultMessage="Page" />,
        pluralLabel: <FormattedMessage id="fullTextSearchPrototype.entity.pages" defaultMessage="Pages" />,
        searchPrefix: "pages",
    },
    News: {
        icon: News,
        label: <FormattedMessage id="fullTextSearchPrototype.entity.news" defaultMessage="News" />,
        pluralLabel: <FormattedMessage id="fullTextSearchPrototype.entity.newsPlural" defaultMessage="News" />,
        searchPrefix: "news",
    },
    Product: {
        icon: Tag,
        label: <FormattedMessage id="fullTextSearchPrototype.entity.product" defaultMessage="Product" />,
        pluralLabel: <FormattedMessage id="fullTextSearchPrototype.entity.products" defaultMessage="Products" />,
        searchPrefix: "products",
    },
    DamFile: {
        icon: Image,
        label: <FormattedMessage id="fullTextSearchPrototype.entity.file" defaultMessage="File" />,
        pluralLabel: <FormattedMessage id="fullTextSearchPrototype.entity.files" defaultMessage="Files" />,
        searchPrefix: "files",
    },
    Redirect: {
        icon: Link,
        label: <FormattedMessage id="fullTextSearchPrototype.entity.redirect" defaultMessage="Redirect" />,
        pluralLabel: <FormattedMessage id="fullTextSearchPrototype.entity.redirects" defaultMessage="Redirects" />,
        searchPrefix: "redirects",
    },
};

export const knownEntityNames = Object.keys(entityTypes);

export function findEntityNameBySearchPrefix(prefix: string): string | undefined {
    return knownEntityNames.find((entityName) => entityTypes[entityName].searchPrefix === prefix.toLowerCase());
}

export function getEntityType(entityName: string): EntityType {
    return entityTypes[entityName] ?? { icon: File, label: entityName, pluralLabel: entityName, searchPrefix: entityName.toLowerCase() };
}
