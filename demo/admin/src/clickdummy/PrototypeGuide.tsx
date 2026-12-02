import { Button } from "@dextinity/admin";
import { Close } from "@dextinity/admin-icons";
import { Paper, Portal, Stack, Typography } from "@mui/material";
import { styled } from "@mui/material/styles";
import { useEffect, useState } from "react";
import { FormattedMessage } from "react-intl";

interface GuideStep {
    title: string;
    text: string;
    findTarget: () => Element | null | undefined;
    isReached: () => boolean;
    /** Does on screen what the step asks for, so that Next keeps the click dummy in the matching state */
    next?: () => Promise<void>;
    /** Undoes the step on screen; without it, Back only moves the guide */
    back?: () => Promise<void>;
    isBackDisabled?: boolean;
}

const findByText = (selector: string, text: string, root: ParentNode = document) =>
    [...root.querySelectorAll(selector)].reverse().find((element) => element.textContent?.includes(text));

const openDialog = () => [...document.querySelectorAll(".MuiDialog-paper")].pop();

const dialogText = () => openDialog()?.textContent ?? "";

const sleep = (milliseconds: number) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));

async function waitFor<T>(find: () => T | null | undefined | false, timeout = 3000): Promise<T | undefined> {
    const start = Date.now();
    while (Date.now() - start < timeout) {
        const result = find();
        if (result) {
            return result;
        }
        await sleep(100);
    }
    return undefined;
}

const click = (element: Element | null | undefined) => (element as HTMLElement | null | undefined)?.click();

const clickDialogButton = async (text: string) => {
    const dialog = openDialog();
    click(dialog && findByText("button", text, dialog));
};

const closeDialog = () => {
    openDialog()?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
};

let sourceFileName = "03.jpg";

const guideSteps: GuideStep[] = [
    {
        title: "Dependents of an image",
        text: "This is the Dependents tab of 03.jpg in the asset manager. It lists all pages, news and other content that use this image.",
        findTarget: () => findByText('[role="tab"]', "Dependents"),
        isReached: () => true,
    },
    {
        title: "Start the change",
        text: "New: “Change dependents” moves usages of this image to another file from the DAM. Click it, or click Next.",
        findTarget: () => findByText("button", "Change dependents"),
        isReached: () => !openDialog() && !findByText(".MuiAlert-root", "now use") && !findByText(".MuiAlert-root", "changed dependents"),
        next: async () => {
            sourceFileName = document.querySelector("h1, .DextinityAdminToolbarTitleItem-root")?.textContent?.trim() || sourceFileName;
            click(findByText("button", "Change dependents"));
        },
    },
    {
        title: "Step 1: Select dependents",
        text: "Select the dependents that should use a different file. Dependents with a custom crop are marked, because their crop is reset to smart crop. Then click Next.",
        findTarget: () => openDialog()?.querySelector(".MuiDataGrid-root"),
        isReached: () => dialogText().includes("Select the dependents"),
        next: async () => {
            const checkboxes = await waitFor(() => {
                const found = openDialog()?.querySelectorAll<HTMLInputElement>(".MuiDataGrid-row input[type=checkbox]");
                return found && found.length > 0 && [...found];
            });
            if (checkboxes && !checkboxes.some((checkbox) => checkbox.checked)) {
                checkboxes.slice(0, 2).forEach((checkbox) => checkbox.click());
                await sleep(200);
            }
            await clickDialogButton("Next");
        },
        back: async () => clickDialogButton("Cancel"),
    },
    {
        title: "Step 2: Choose the new file",
        text: "Pick the replacement in the existing DAM chooser. Search and folders work as usual. Then click Next.",
        findTarget: () => openDialog(),
        isReached: () => dialogText().includes("Asset Manager"),
        next: async () => {
            const rows = await waitFor(() => {
                const found = openDialog()?.querySelectorAll(".MuiDataGrid-row");
                return found && found.length > 0 && [...found];
            });
            const isAnyFileChecked = openDialog()?.querySelector(".MuiDataGrid-row input[type=checkbox]:checked");
            if (rows && !isAnyFileChecked) {
                const row = rows.find((candidate) => !candidate.textContent?.includes(sourceFileName)) ?? rows[0];
                const checkbox = row.querySelector("input[type=checkbox]");
                // Variant "separate dialogs" uses the DAM dialog without checkboxes, there the file name is a button
                click(checkbox ?? row.querySelector("button"));
                await sleep(300);
            }
            if (dialogText().includes("Change dependents")) {
                await clickDialogButton("Next");
            }
        },
        back: async () => {
            if (openDialog() && findByText("button", "Back", openDialog() as Element)) {
                await clickDialogButton("Back");
            } else {
                closeDialog();
            }
        },
    },
    {
        title: "Step 3: Confirm",
        text: "The warnings explain that crops are reset to smart crop and that all changed dependents must be reviewed. Tick the checkbox and apply the change.",
        findTarget: () => findByText("label", "I understand"),
        isReached: () => Boolean(findByText("label", "I understand")),
        next: async () => {
            const checkbox = findByText("label", "I understand")?.querySelector<HTMLInputElement>("input[type=checkbox]");
            if (checkbox && !checkbox.checked) {
                checkbox.click();
                await sleep(200);
            }
            const dialog = openDialog();
            const applyButton =
                dialog && [...dialog.querySelectorAll("button")].find((button) => /Change \d+ dependent/.test(button.textContent ?? ""));
            click(applyButton);
        },
        back: async () => clickDialogButton("Back"),
    },
    {
        title: "Nothing is deleted",
        text: "The old file stays in the DAM. Open the new file to review the changed dependents.",
        findTarget: () => findByText(".MuiAlert-root", "now use"),
        isReached: () => !openDialog() && Boolean(findByText(".MuiAlert-root", "now use")),
        next: async () => click(findByText(".MuiAlert-root a, .MuiAlert-root button", "to review")),
        isBackDisabled: true,
    },
    {
        title: "Review the changed dependents",
        text: "Every changed dependent is marked “Needs review”. Click a chip to compare before and after.",
        findTarget: () => findByText(".MuiChip-root", "Needs review") ?? findByText(".MuiAlert-root", "changed dependents"),
        isReached: () => !openDialog() && Boolean(findByText(".MuiAlert-root", "changed dependents")),
        next: async () => click(findByText(".MuiChip-root", "Needs review")),
        isBackDisabled: true,
    },
    {
        title: "Before and after",
        text: "Compare the old crop with the new smart crop. Adjust the crop in the editor if needed, then mark the dependent as reviewed.",
        findTarget: () => openDialog(),
        isReached: () => dialogText().includes("Mark as reviewed"),
        next: async () => clickDialogButton("Mark as reviewed"),
        back: async () => closeDialog(),
    },
];

const getFurthestReachedStepIndex = () => guideSteps.reduce((furthest, step, index) => (step.isReached() ? index : furthest), 0);

interface PrototypeGuideProps {
    onClose: () => void;
}

export const PrototypeGuide = ({ onClose }: PrototypeGuideProps) => {
    const [stepIndex, setStepIndex] = useState(0);
    const [targetRect, setTargetRect] = useState<DOMRect>();
    const [isBusy, setIsBusy] = useState(false);
    const step = guideSteps[stepIndex];
    const isLastStep = stepIndex === guideSteps.length - 1;

    useEffect(() => {
        // Follow the click dummy: jump to a step when the screen state changes, but leave Back/Next of the guide alone otherwise
        let lastReachedStepIndex = getFurthestReachedStepIndex();
        const interval = window.setInterval(() => {
            const reachedStepIndex = getFurthestReachedStepIndex();
            if (reachedStepIndex !== lastReachedStepIndex) {
                lastReachedStepIndex = reachedStepIndex;
                setStepIndex(reachedStepIndex);
            }
        }, 250);
        return () => window.clearInterval(interval);
    }, []);

    useEffect(() => {
        const updateTargetRect = () => setTargetRect(guideSteps[stepIndex].findTarget()?.getBoundingClientRect());
        updateTargetRect();
        const interval = window.setInterval(updateTargetRect, 250);
        return () => window.clearInterval(interval);
    }, [stepIndex]);

    const moveTo = async (action: (() => Promise<void>) | undefined, fallbackStepIndex: number) => {
        if (!action) {
            setStepIndex(fallbackStepIndex);
            return;
        }
        setIsBusy(true);
        try {
            const reachedStepIndexBefore = getFurthestReachedStepIndex();
            await action();
            const reachedStepIndex = await waitFor(() => {
                const reached = getFurthestReachedStepIndex();
                return reached !== reachedStepIndexBefore && reached;
            });
            setStepIndex(reachedStepIndex ?? fallbackStepIndex);
        } finally {
            setIsBusy(false);
        }
    };

    const goNext = async () => {
        if (isLastStep) {
            await step.next?.();
            onClose();
            return;
        }
        await moveTo(step.next, stepIndex + 1);
    };

    const goBack = () => moveTo(step.back, stepIndex - 1);

    const cardPosition = getCardPosition(targetRect);

    return (
        <Portal>
            {targetRect && (
                <Highlight
                    style={{
                        top: targetRect.top - 6,
                        left: targetRect.left - 6,
                        width: targetRect.width + 12,
                        height: targetRect.height + 12,
                    }}
                />
            )}
            <Card elevation={4} style={cardPosition}>
                <Stack spacing={2}>
                    <Stack direction="row" alignItems="center" spacing={2}>
                        <Typography variant="overline" color="warning.dark" sx={{ flexGrow: 1 }}>
                            <FormattedMessage
                                id="clickDummy.guide.progress"
                                defaultMessage="Guide · {step} of {total}"
                                values={{ step: stepIndex + 1, total: guideSteps.length }}
                            />
                        </Typography>
                        <Button variant="textDark" size="small" startIcon={<Close />} onClick={onClose}>
                            <FormattedMessage id="clickDummy.guide.end" defaultMessage="End guide" />
                        </Button>
                    </Stack>
                    <Typography variant="h5">{step.title}</Typography>
                    <Typography variant="body2">{step.text}</Typography>
                    <Stack direction="row" spacing={2} justifyContent="flex-end">
                        <Button variant="textDark" disabled={stepIndex === 0 || step.isBackDisabled || isBusy} onClick={goBack}>
                            <FormattedMessage id="clickDummy.guide.back" defaultMessage="Back" />
                        </Button>
                        <Button disabled={isBusy} onClick={goNext}>
                            {isLastStep ? (
                                <FormattedMessage id="clickDummy.guide.finish" defaultMessage="Finish" />
                            ) : (
                                <FormattedMessage id="clickDummy.guide.next" defaultMessage="Next" />
                            )}
                        </Button>
                    </Stack>
                </Stack>
            </Card>
        </Portal>
    );
};

const cardWidth = 360;
const cardHeight = 290;
const gap = 16;

function getCardPosition(targetRect?: DOMRect) {
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    if (!targetRect) {
        return { right: gap, bottom: gap };
    }
    const left = Math.min(Math.max(targetRect.left, gap), viewportWidth - cardWidth - gap);
    const isTargetVisible = targetRect.bottom > 0 && targetRect.top < viewportHeight;
    if (!isTargetVisible) {
        return { right: gap, top: 120 };
    }
    if (targetRect.bottom + gap + cardHeight < viewportHeight) {
        return { top: targetRect.bottom + gap, left };
    }
    if (targetRect.top - gap - cardHeight > 60) {
        return { top: targetRect.top - gap - cardHeight, left };
    }
    // Target fills the viewport, e.g. a dialog: keep the card out of the way in the corner
    return { right: gap, top: 120 };
}

const Highlight = styled("div")`
    position: fixed;
    z-index: 1900;
    pointer-events: none;
    border: 3px solid ${({ theme }) => theme.palette.warning.main};
    border-radius: ${({ theme }) => theme.spacing(1)};
    transition: all 200ms ease;
`;

const Card = styled(Paper)`
    position: fixed;
    z-index: 1950;
    width: ${cardWidth}px;
    padding: ${({ theme }) => theme.spacing(4)};
    border-top: 4px solid ${({ theme }) => theme.palette.warning.main};
`;
