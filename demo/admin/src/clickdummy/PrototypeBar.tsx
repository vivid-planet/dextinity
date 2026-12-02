import { styled } from "@mui/material/styles";
import { useState } from "react";
import { FormattedMessage } from "react-intl";

export const prototypeBarHeight = 36;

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

// Deliberately plain HTML with system styles, so the bar doesn't read as part of the Dextinity admin
export const PrototypeBar = ({ onStartGuide, onRestart }: PrototypeBarProps) => {
    const [variant, setVariant] = useState("stepper");

    return (
        <Bar>
            <Note>
                <FormattedMessage id="clickDummy.bar.badge" defaultMessage="Click dummy" />
            </Note>
            <Description>
                <FormattedMessage
                    id="clickDummy.bar.description"
                    defaultMessage="Prototype for “Change dependents” in the DAM, not the actual application. Nothing is saved."
                />
            </Description>
            <Spacer />
            <label>
                <FormattedMessage id="clickDummy.bar.stepIndicator" defaultMessage="Step indicator" />{" "}
                <select
                    value={variant}
                    onChange={(event) => {
                        setVariant(event.target.value);
                        window.dispatchEvent(new CustomEvent(prototypeEvents.setStepIndicatorVariant, { detail: event.target.value }));
                    }}
                >
                    {stepIndicatorVariants.map(({ value, label }) => (
                        <option key={value} value={value}>
                            {label}
                        </option>
                    ))}
                </select>
            </label>
            <LinkButton
                type="button"
                onClick={() => {
                    window.dispatchEvent(new CustomEvent(prototypeEvents.reset));
                    setVariant("stepper");
                    onRestart();
                }}
            >
                <FormattedMessage id="clickDummy.bar.restart" defaultMessage="Restart" />
            </LinkButton>
            <LinkButton
                type="button"
                onClick={() => {
                    window.dispatchEvent(new CustomEvent(prototypeEvents.reset));
                    window.dispatchEvent(new CustomEvent(prototypeEvents.setStepIndicatorVariant, { detail: variant }));
                    onStartGuide();
                }}
            >
                <FormattedMessage id="clickDummy.bar.startGuide" defaultMessage="Start guide" />
            </LinkButton>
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
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 0 16px;
    background-color: #fff;
    border-bottom: 1px solid #ddd;
    color: #555;
    font:
        13px/1.2 system-ui,
        -apple-system,
        sans-serif;

    select {
        font: inherit;
        margin-left: 4px;
    }
`;

const Note = styled("strong")`
    color: #d11700;
    font-weight: 600;
    white-space: nowrap;
`;

const Description = styled("span")`
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
`;

const Spacer = styled("div")`
    flex: 1;
`;

const LinkButton = styled("button")`
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-decoration: underline;
    cursor: pointer;
    white-space: nowrap;
`;
