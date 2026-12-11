export interface ComponentDocsLinkProps {
    component: string;
    docsId: string | undefined;
}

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
