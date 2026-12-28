import { useRef } from "react";

import { Button } from "../../../components/button/Button";
import { Dialog } from "../../../components/dialog/Dialog";
import { Icon } from "../../../components/icon/Icon";
import { ScenarioContent, useScenario } from "../../scenario";
import { ChangeTimeline, NoChanges, useItemEntries } from "./ChangeTimeline";
import { useHistory } from "./HistoryContext";
import { itemTypeLabels } from "./historyData";
import styles from "./historyPrototype.module.scss";

/** The history of an item on top of the page the user works on, without leaving it. */
export function HistoryDialog({ itemId, open, onOpenChange }: { itemId: string; open: boolean; onOpenChange: (open: boolean) => void }) {
    const { items, entries: allEntries, setMarkedEntryId } = useHistory();
    const scenario = useScenario();
    const bodyRef = useRef<HTMLDivElement>(null);
    const item = items.find((candidate) => candidate.id === itemId);
    const entries = useItemEntries(allEntries, itemId);
    if (item == null) {
        return null;
    }
    return (
        <Dialog
            open={open}
            onOpenChange={onOpenChange}
            title="History"
            description={`${item.name} · ${entries.length === 1 ? "1 change" : `${entries.length} changes`}`}
            // The first focusable element is a button further down, which would open the dialog scrolled to it
            initialFocus={bodyRef}
            slotProps={{ body: { ref: bodyRef, tabIndex: 0, role: "region", "aria-label": "Changes", className: styles.dialogBody } }}
            footer={
                <Button
                    variant="outlined"
                    color="secondary"
                    endIcon={<Icon name="arrow-right" />}
                    href={`#history/${itemId}`}
                    onClick={() => {
                        setMarkedEntryId(null);
                        onOpenChange(false);
                    }}
                >
                    Open and filter as page
                </Button>
            }
        >
            <ScenarioContent scenario={scenario}>
                {entries.length === 0 ? <NoChanges /> : <ChangeTimeline entries={entries} itemType={itemTypeLabels[item.type]} headingLevel="h3" />}
            </ScenarioContent>
        </Dialog>
    );
}
