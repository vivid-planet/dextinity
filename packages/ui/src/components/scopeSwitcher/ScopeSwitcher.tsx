import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { clsx } from "clsx";
import { forwardRef, type HTMLAttributes, type KeyboardEvent, useEffect, useId, useRef, useState } from "react";

import { useMediaQuery } from "../appShell/useMediaQuery";
import { Field } from "../field/Field";
import { Icon } from "../icon/Icon";
import { IconButton } from "../iconButton/IconButton";
import { Input } from "../input/Input";
import { Popover, type PopoverPlacement } from "../popover/Popover";
import styles from "./ScopeSwitcher.module.scss";

/**
 * One value of a scope dimension, e.g. the country Austria.
 */
export interface ScopeSwitcherOption {
    value: string;
    label: string;
    /** Short form for narrow top bars and the recent scopes, e.g. "AT". Also found by the search. */
    shortLabel?: string;
}

/**
 * One dimension of the scope, e.g. country or language.
 */
export interface ScopeSwitcherDimension {
    /** Stable key of the dimension. */
    key: string;
    /** Shown above the dimension's column, or above its options on phones. */
    label: string;
    options: ScopeSwitcherOption[];
}

export interface ScopeSwitcherLabels {
    /** Accessible name of the trigger, followed by the current scope. */
    trigger: string;
    /** Accessible name of the search field. */
    search: string;
    /** Placeholder of the search field. */
    searchPlaceholder: string;
    /** Above the recently used scopes. */
    recent: string;
    /** Shown when the search finds no scope. */
    noResults: string;
    /** Accessible name of the button that goes back to the previous dimension on phones, where the picker shows one at a time. */
    back: string;
    /** The position of the shown dimension on phones, e.g. "1 of 3". */
    step: (current: number, total: number) => string;
}

const defaultLabels: ScopeSwitcherLabels = {
    trigger: "Change scope",
    search: "Search scopes",
    searchPlaceholder: "Search, e.g. ch fr",
    recent: "Recent",
    noResults: "No matching scope",
    back: "Back",
    step: (current, total) => `${current} of ${total}`,
};

// Below this width the popup has no room for a column per dimension, so it shows one dimension at a time
const stepByStepQuery = "(width < 600px)";

const separator = " · ";
const maxSearchResults = 30;

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type ScopeSwitcherOwnerState = {
    searchable: boolean;
    /** Whether the picker shows one dimension at a time, on phones. */
    stepByStep: boolean;
};

export interface ScopeSwitcherProps extends Omit<HTMLAttributes<HTMLButtonElement>, "className" | "children" | "onChange"> {
    /** Two or three dimensions, e.g. country and language. */
    dimensions: ScopeSwitcherDimension[];
    /** The selected option's value per dimension, in the order of `dimensions`. */
    value: string[];
    /** Called with the new scope. The app then reloads the content in place. */
    onChange: (value: string[]) => void;
    /**
     * The scopes to choose from, each with one value per dimension in the order of `dimensions`, e.g. the ones the user has access to.
     * Options that none of them combines with the dimensions before aren't shown. Without it, every combination is a scope.
     */
    scopes?: string[][];
    /** Whether the picker is open. */
    open: boolean;
    /** Called when the picker opens or closes. */
    onOpenChange: (open: boolean) => void;
    /** Recently used scopes, listed at the bottom for a quick switch. */
    recent?: string[][];
    /**
     * Shows a search across all dimensions above the columns, e.g. "ch fr" finds Switzerland · French. Picking a result closes the picker.
     *
     * @defaultValue `true`
     */
    searchable?: boolean;
    /**
     * The preferred position of the popup next to the trigger. The popup flips when there isn't enough room.
     *
     * @defaultValue `"bottom-end"`
     */
    placement?: PopoverPlacement;
    /** The built-in texts. */
    labels?: Partial<ScopeSwitcherLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
}

function optionOf(dimension: ScopeSwitcherDimension | undefined, value: string | undefined) {
    return dimension?.options.find((option) => option.value === value);
}

function scopeText(dimensions: ScopeSwitcherDimension[], value: string[], short: boolean) {
    return dimensions
        .map((dimension, index) => {
            const option = optionOf(dimension, value[index]);
            return short ? (option?.shortLabel ?? option?.label) : option?.label;
        })
        .filter((text) => text != null)
        .join(separator);
}

function combinations(dimensions: ScopeSwitcherDimension[]): ScopeSwitcherOption[][] {
    return dimensions.reduce<ScopeSwitcherOption[][]>(
        (combos, dimension) => combos.flatMap((combo) => dimension.options.map((option) => [...combo, option])),
        [[]],
    );
}

function isSameScope(scope: string[], other: string[]) {
    return scope.every((optionValue, index) => optionValue === other[index]);
}

/** The options of a dimension that exist together with the values of the dimensions before it. */
function availableOptions(dimension: ScopeSwitcherDimension, index: number, value: string[], scopes: string[][] | undefined) {
    if (scopes == null) {
        return dimension.options;
    }
    const matching = scopes.filter((scope) => isSameScope(scope.slice(0, index), value));
    return dimension.options.filter((option) => matching.some((scope) => scope[index] === option.value));
}

/**
 * The scope after picking an option: keeps the values before it and the preferred ones after it, or takes the closest scope when they
 * don't exist together.
 */
function changeOption(value: string[], index: number, optionValue: string, scopes: string[][] | undefined, preferred = value) {
    const changed = value.map((current, i) => (i === index ? optionValue : i < index ? current : preferred[i]));
    if (scopes == null) {
        return changed;
    }
    const countSame = (scope: string[]) => scope.filter((candidate, i) => candidate === changed[i]).length;
    const [closest] = scopes
        .filter((scope) => isSameScope(scope.slice(0, index + 1), changed))
        .sort((scope, other) => countSame(other) - countSame(scope));
    return closest ?? changed;
}

function matchesQuery(combo: ScopeSwitcherOption[], terms: string[]) {
    const words = combo.flatMap((option) => [option.label, option.shortLabel ?? "", option.value].map((word) => word.toLowerCase()));
    return terms.every((term) => words.some((word) => word.startsWith(term)));
}

/**
 * Picks the global scope, e.g. country · language: a search across all dimensions, a column per dimension, and the recently used
 * scopes. On phones, where the columns don't fit, it shows one dimension after the other and changes the scope after the last.
 */
export const ScopeSwitcher = forwardRef<HTMLButtonElement, ScopeSwitcherProps>(function ScopeSwitcher(
    {
        dimensions,
        value,
        onChange,
        scopes,
        open,
        onOpenChange,
        recent: recentProp,
        searchable = true,
        placement = "bottom-end",
        labels: labelsProp,
        className,
        ...restProps
    },
    ref,
) {
    const labels = { ...defaultLabels, ...labelsProp };
    const narrow = useMediaQuery(stepByStepQuery);
    const ownerState: ScopeSwitcherOwnerState = { searchable, stepByStep: narrow && dimensions.length > 1 };
    const [query, setQuery] = useState("");
    const [step, setStep] = useState(0);
    // The values picked in the steps so far; the other dimensions show the current scope, so a reopened picker starts from it
    const [stepPicks, setStepPicks] = useState<string[]>([]);
    const draft = value.map((current, index) => stepPicks[index] ?? current);
    // The values the user had or picked since the picker opened. Moving through a column with the arrow keys passes scopes that lack
    // them, which must not replace them
    const preferredRef = useRef<string[] | null>(null);
    const previousStep = useRef(step);
    const stepOptionsRef = useRef<HTMLDivElement>(null);
    const columnId = useId();
    const recent = scopes == null ? recentProp : recentProp?.filter((scope) => scopes.some((candidate) => isSameScope(candidate, scope)));
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    const results =
        terms.length > 0
            ? combinations(dimensions)
                  .filter(
                      (combo) =>
                          scopes == null ||
                          scopes.some((scope) =>
                              isSameScope(
                                  scope,
                                  combo.map((option) => option.value),
                              ),
                          ),
                  )
                  .filter((combo) => matchesQuery(combo, terms))
                  .slice(0, maxSearchResults)
            : [];

    useEffect(() => {
        if (!open) {
            preferredRef.current = null;
        }
    }, [open]);

    function reset() {
        setQuery("");
        setStep(0);
        setStepPicks([]);
    }

    function pick(nextValue: string[]) {
        onChange(nextValue);
        onOpenChange(false);
        reset();
    }

    function pickColumnOption(index: number, optionValue: string) {
        const preferred = preferredRef.current ?? value;
        const nextValue = changeOption(value, index, optionValue, scopes, preferred);
        preferredRef.current = preferred.map((current, i) => (i <= index ? nextValue[i] : current));
        onChange(nextValue);
    }

    function pickStepOption(optionValue: string) {
        const nextDraft = changeOption(draft, step, optionValue, scopes);
        if (step === dimensions.length - 1) {
            pick(nextDraft);
        } else {
            setStepPicks(nextDraft.slice(0, step + 1));
            setStep(step + 1);
        }
    }

    // Each step replaces the options, so the focus moves to the new ones instead of falling back to the popup
    useEffect(() => {
        if (previousStep.current !== step) {
            const options = stepOptionsRef.current;
            (options?.querySelector<HTMLElement>('[aria-current="true"]') ?? options?.querySelector<HTMLElement>("button"))?.focus();
        }
        previousStep.current = step;
    }, [step]);

    function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === "Enter" && results.length > 0) {
            event.preventDefault();
            pick(results[0].map((option) => option.value));
        }
    }

    const longText = scopeText(dimensions, value, false);

    return (
        <Popover
            open={open}
            onOpenChange={(nextOpen) => {
                onOpenChange(nextOpen);
                if (!nextOpen) {
                    reset();
                }
            }}
            placement={placement}
            className={styles.popup}
            data-stepbystep={ownerState.stepByStep ? "" : undefined}
            style={{ "--dextinity-scope-switcher-columns": ownerState.stepByStep ? 1 : dimensions.length }}
            trigger={
                <button
                    type="button"
                    aria-label={`${labels.trigger}: ${longText}`}
                    {...restProps}
                    ref={ref}
                    data-searchable={ownerState.searchable ? "" : undefined}
                    data-stepbystep={ownerState.stepByStep ? "" : undefined}
                    className={clsx(styles.root, className)}
                >
                    <Icon name="globe" className={styles.icon} />
                    <span className={styles.text}>
                        <span className={styles.longText}>{longText}</span>
                        <span className={styles.shortText}>{scopeText(dimensions, value, true)}</span>
                    </span>
                    <Icon name="chevron-down" className={styles.chevron} />
                </button>
            }
        >
            {ownerState.searchable && (
                <Field label={labels.search} prefix={<Icon name="search" />} size="small" className={styles.search}>
                    <Input
                        name="scope-search"
                        type="search"
                        placeholder={labels.searchPlaceholder}
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        onKeyDown={handleSearchKeyDown}
                        autoComplete="off"
                    />
                </Field>
            )}
            {terms.length > 0 ? (
                <div className={styles.results}>
                    {results.length === 0 ? (
                        <p className={styles.noResults}>{labels.noResults}</p>
                    ) : (
                        results.map((combo) => {
                            const comboValue = combo.map((option) => option.value);
                            return (
                                <button
                                    key={comboValue.join("/")}
                                    type="button"
                                    className={styles.option}
                                    aria-current={comboValue.every((optionValue, index) => optionValue === value[index]) ? "true" : undefined}
                                    onClick={() => pick(comboValue)}
                                >
                                    {combo.map((option) => option.label).join(separator)}
                                </button>
                            );
                        })
                    )}
                </div>
            ) : ownerState.stepByStep ? (
                <div className={styles.step}>
                    <div className={styles.stepHeader}>
                        {step > 0 && (
                            <IconButton variant="text" color="secondary" size="small" aria-label={labels.back} onClick={() => setStep(step - 1)}>
                                <Icon name="chevron-left" />
                            </IconButton>
                        )}
                        <span className={styles.stepTitle}>
                            <span id={`${columnId}-step`} className={styles.columnLabel}>
                                {dimensions[step].label}
                            </span>
                            {step > 0 && <span className={styles.stepPicked}>{scopeText(dimensions.slice(0, step), draft, false)}</span>}
                        </span>
                        <span className={styles.stepCount}>{labels.step(step + 1, dimensions.length)}</span>
                    </div>
                    <div ref={stepOptionsRef} role="group" aria-labelledby={`${columnId}-step`} className={styles.columnOptions}>
                        {availableOptions(dimensions[step], step, draft, scopes).map((option) => (
                            <button
                                key={option.value}
                                type="button"
                                className={styles.option}
                                aria-current={option.value === draft[step] ? "true" : undefined}
                                onClick={() => pickStepOption(option.value)}
                            >
                                <span className={styles.optionLabel}>{option.label}</span>
                                {option.shortLabel != null && <span className={styles.optionShortLabel}>{option.shortLabel}</span>}
                            </button>
                        ))}
                    </div>
                </div>
            ) : (
                <div className={styles.columns}>
                    {dimensions.map((dimension, index) => (
                        <div key={dimension.key} className={styles.column}>
                            <span id={`${columnId}-${dimension.key}`} className={styles.columnLabel}>
                                {dimension.label}
                            </span>
                            <BaseRadioGroup
                                aria-labelledby={`${columnId}-${dimension.key}`}
                                value={value[index] ?? null}
                                onValueChange={(optionValue) => pickColumnOption(index, String(optionValue))}
                                className={styles.columnOptions}
                            >
                                {availableOptions(dimension, index, value, scopes).map((option) => (
                                    <BaseRadio.Root key={option.value} value={option.value} className={styles.option}>
                                        <span className={styles.optionLabel}>{option.label}</span>
                                        {option.shortLabel != null && <span className={styles.optionShortLabel}>{option.shortLabel}</span>}
                                    </BaseRadio.Root>
                                ))}
                            </BaseRadioGroup>
                        </div>
                    ))}
                </div>
            )}
            {recent != null && recent.length > 0 && terms.length === 0 && (
                <div className={styles.recent} role="group" aria-label={labels.recent}>
                    <span className={styles.recentLabel}>{labels.recent}</span>
                    {recent.map((recentValue) => (
                        <button key={recentValue.join("/")} type="button" className={styles.recentScope} onClick={() => pick(recentValue)}>
                            {scopeText(dimensions, recentValue, true)}
                        </button>
                    ))}
                </div>
            )}
        </Popover>
    );
});
