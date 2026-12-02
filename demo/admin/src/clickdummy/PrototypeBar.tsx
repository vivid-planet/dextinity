import { Button } from "@dextinity/admin";
import { Play, Reset } from "@dextinity/admin-icons";
import { Chip, MenuItem, Select, Typography } from "@mui/material";
import { styled } from "@mui/material/styles";
import { useState } from "react";
import { FormattedMessage } from "react-intl";

export const prototypeBarHeight = 48;

const prototypeEvents = {
    setStepIndicatorVariant: "changeDependentsPrototype:setStepIndicatorVariant",
    reset: "changeDependentsPrototype:reset",
};

const stepIndicatorVariants = [
    { value: "stepper", label: "A · Stepper bar" },
    { value: "title", label: "B · Step in dialog title" },
    { value: "footer", label: "C · Step counter in footer" },
    { value: "dots", label: "D · Dots in footer" },
    { value: "separateDialogs", label: "E · Separate dialogs" },
];

interface PrototypeBarProps {
    onStartGuide: () => void;
    onRestart: () => void;
}

export const PrototypeBar = ({ onStartGuide, onRestart }: PrototypeBarProps) => {
    const [variant, setVariant] = useState("stepper");

    return (
        <Bar>
            <Chip color="warning" label={<FormattedMessage id="clickDummy.bar.badge" defaultMessage="Prototype" />} />
            <Typography variant="body2">
                <FormattedMessage
                    id="clickDummy.bar.description"
                    defaultMessage="Click dummy for “Change dependents” in the DAM, not the actual application. Nothing is saved."
                />
            </Typography>
            <Spacer />
            <Typography variant="body2">
                <FormattedMessage id="clickDummy.bar.stepIndicator" defaultMessage="Step indicator:" />
            </Typography>
            <VariantSelect
                size="small"
                value={variant}
                onChange={(event) => {
                    const value = String(event.target.value);
                    setVariant(value);
                    window.dispatchEvent(new CustomEvent(prototypeEvents.setStepIndicatorVariant, { detail: value }));
                }}
                MenuProps={{ sx: { zIndex: 2100 } }}
            >
                {stepIndicatorVariants.map(({ value, label }) => (
                    <MenuItem key={value} value={value}>
                        {label}
                    </MenuItem>
                ))}
            </VariantSelect>
            <BarButton
                variant="textLight"
                startIcon={<Reset />}
                onClick={() => {
                    window.dispatchEvent(new CustomEvent(prototypeEvents.reset));
                    setVariant("stepper");
                    onRestart();
                }}
            >
                <FormattedMessage id="clickDummy.bar.restart" defaultMessage="Restart" />
            </BarButton>
            <Button startIcon={<Play />} onClick={onStartGuide}>
                <FormattedMessage id="clickDummy.bar.startGuide" defaultMessage="Start guide" />
            </Button>
        </Bar>
    );
};

const Bar = styled("div")`
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    height: ${prototypeBarHeight}px;
    z-index: 2000;
    display: flex;
    align-items: center;
    gap: ${({ theme }) => theme.spacing(3)};
    padding: ${({ theme }) => theme.spacing(0, 4)};
    background-color: ${({ theme }) => theme.palette.grey[800]};
    color: ${({ theme }) => theme.palette.common.white};
    border-bottom: 3px solid ${({ theme }) => theme.palette.warning.main};
`;

const Spacer = styled("div")`
    flex: 1;
`;

const VariantSelect = styled(Select)`
    min-width: 240px;
    background-color: ${({ theme }) => theme.palette.background.paper};
`;

const BarButton = styled(Button)`
    color: ${({ theme }) => theme.palette.common.white};
`;
