export interface ComponentDocsLinkProps {
    component: string;
    docsId: string | undefined;
}

/**
 * The name of a component of this package, linked to its docs page when it has one.
 */
export function ComponentDocsLink({ component, docsId }: ComponentDocsLinkProps) {
    if (docsId === undefined) {
        return <code>{component}</code>;
    }
    return (
        <a href={`/?path=/docs/${docsId}--docs`} target="_top">
            {component}
        </a>
    );
}
