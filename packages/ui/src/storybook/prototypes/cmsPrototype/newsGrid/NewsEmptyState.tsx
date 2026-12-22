import { Button } from "../../../../components/button/Button";
import { EmptyState } from "../../../../components/emptyState/EmptyState";
import { Icon } from "../../../../components/icon/Icon";

export function NewsEmptyState({ hasArticles, onReset }: { hasArticles: boolean; onReset: () => void }) {
    return hasArticles ? (
        <EmptyState
            icon={<Icon name="search" />}
            title="No matching articles"
            description="Check the spelling or reset the filters."
            actions={
                <Button variant="outlined" color="secondary" size="small" onClick={onReset}>
                    Reset filters
                </Button>
            }
        />
    ) : (
        <EmptyState
            icon={<Icon name="news" />}
            title="No articles yet"
            description="Articles appear here once they are created, newest first."
            actions={
                <Button size="small" startIcon={<Icon name="plus" />} href="#news/new">
                    New article
                </Button>
            }
        />
    );
}
