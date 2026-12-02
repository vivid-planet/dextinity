import { Button } from "@dextinity/admin";
import { Close } from "@dextinity/admin-icons";
import { IconButton, Paper, Portal, Stack, Typography } from "@mui/material";
import { styled } from "@mui/material/styles";
import { useEffect, useState } from "react";
import { FormattedMessage } from "react-intl";

interface GuideStep {
    title: string;
    text: string;
    findTarget: () => Element | null | undefined;
    isDone?: () => boolean;
}

const findByText = (selector: string, text: string) =>
    [...document.querySelectorAll(selector)].reverse().find((element) => element.textContent?.includes(text));

const openDialog = () => [...document.querySelectorAll(".MuiDialog-paper")].pop();

const guideSteps: GuideStep[] = [
    {
        title: "Dependents of an image",
        text: "This is the Dependents tab of 03.jpg in the asset manager. It lists all pages, news and other content that use this image.",
        findTarget: () => findByText('[role="tab"]', "Dependents"),
        isDone: () => Boolean(findByText("button", "Change dependents")),
    },
    {
        title: "Start the change",
        text: "New: “Change dependents” moves usages of this image to another file from the DAM. Click it.",
        findTarget: () => findByText("button", "Change dependents"),
        isDone: () => Boolean(openDialog()),
    },
    {
        title: "Step 1: Select dependents",
        text: "Select the dependents that should use a different file. Dependents with a custom crop are marked, because their crop is reset to smart crop. Then click Next.",
        findTarget: () => openDialog()?.querySelector(".MuiDataGrid-root"),
        isDone: () => Boolean(openDialog()?.textContent?.includes("Asset Manager")),
    },
    {
        title: "Step 2: Choose the new file",
        text: "Pick the replacement in the existing DAM chooser. Search and folders work as usual. Then click Next.",
        findTarget: () => openDialog(),
        isDone: () => Boolean(findByText("label", "I understand")),
    },
    {
        title: "Step 3: Confirm",
        text: "The warnings explain that crops are reset to smart crop and that all changed dependents must be reviewed. Tick the checkbox and apply the change.",
        findTarget: () => findByText("label", "I understand"),
        isDone: () => !openDialog() && Boolean(findByText(".MuiAlert-root", "now use")),
    },
    {
        title: "Nothing is deleted",
        text: "The old file stays in the DAM. Open the new file to review the changed dependents.",
        findTarget: () => findByText(".MuiAlert-root", "now use"),
        isDone: () => Boolean(findByText(".MuiAlert-root", "changed dependents")),
    },
    {
        title: "Review the changed dependents",
        text: "Every changed dependent is marked “Needs review”. Click a chip to compare before and after, adjust the crop in the editor if needed, and mark it as reviewed.",
        findTarget: () => findByText(".MuiChip-root", "Needs review") ?? findByText(".MuiAlert-root", "changed dependents"),
    },
];

interface PrototypeGuideProps {
    onClose: () => void;
}

export const PrototypeGuide = ({ onClose }: PrototypeGuideProps) => {
    const [stepIndex, setStepIndex] = useState(0);
    const [targetRect, setTargetRect] = useState<DOMRect>();
    const step = guideSteps[stepIndex];
    const isLastStep = stepIndex === guideSteps.length - 1;

    useEffect(() => {
        const interval = window.setInterval(() => {
            if (step.isDone?.() && !isLastStep) {
                setStepIndex((index) => index + 1);
                return;
            }
            setTargetRect(step.findTarget()?.getBoundingClientRect());
        }, 250);
        return () => window.clearInterval(interval);
    }, [step, isLastStep]);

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
                        <IconButton size="small" onClick={onClose}>
                            <Close />
                        </IconButton>
                    </Stack>
                    <Typography variant="h5">{step.title}</Typography>
                    <Typography variant="body2">{step.text}</Typography>
                    <Stack direction="row" spacing={2} justifyContent="flex-end">
                        <Button variant="textDark" disabled={stepIndex === 0} onClick={() => setStepIndex(stepIndex - 1)}>
                            <FormattedMessage id="clickDummy.guide.back" defaultMessage="Back" />
                        </Button>
                        <Button onClick={() => (isLastStep ? onClose() : setStepIndex(stepIndex + 1))}>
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
