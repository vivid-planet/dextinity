import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { clsx } from "clsx";
import {
    type ButtonHTMLAttributes,
    forwardRef,
    type HTMLAttributes,
    type KeyboardEvent,
    useEffect,
    useId,
    useImperativeHandle,
    useRef,
    useState,
} from "react";

import { useMediaQuery } from "../appShell/useMediaQuery";
import { Button } from "../button/Button";
import { Chip } from "../chip/Chip";
import { Drawer } from "../drawer/Drawer";
import { Field } from "../field/Field";
import { Icon } from "../icon/Icon";
import { Input } from "../input/Input";
import { Popover, type PopoverPlacement } from "../popover/Popover";
import { TopBarContextReset } from "../topBar/topBarPopupPositioning";
import styles from "./ScopeSwitcher.module.scss";

/**
 * One value of a scope dimension, e.g. the country Austria.
 */
export interface ScopeSwitcherOption {
    value: string;
    label: string;
    /** Short form where a whole scope has little room, e.g. "AT" in a narrow top bar. Also found by the search. */
    shortLabel?: string;
}

/**
 * One dimension of the scope, e.g. country or language.
 */
export interface ScopeSwitcherDimension {
    /** Stable key of the dimension. */
    key: string;
    /** Shown above the dimension's column, or as the name of its level on phones. */
    label: string;
    options: ScopeSwitcherOption[];
}

export interface ScopeSwitcherLabels {
    /** Accessible name of the trigger, followed by the current scope. Also the title of the picker on phones. */
    trigger: string;
    /** Accessible name of the search field. */
    search: string;
    /** Placeholder of the search field. */
    searchPlaceholder: string;
    /** Above the recently used scopes. */
    recent: string;
    /** Shown when the search finds no scope. */
    noResults: string;
    /** The button that goes from the options of one dimension back to all dimensions, on phones. */
    back: string;
    /** Marks a dimension whose picked option isn't applied yet, on phones. */
    changed: string;
    /** The button that applies the picked options, on phones, while nothing is changed. */
    apply: string;
    /** The button that applies the picked options, on phones, e.g. "Switch to Germany · German". */
    applyScope: (scope: string) => string;
    /** Accessible name of the button that closes the picker, on phones. */
    close: string;
}

const defaultLabels: ScopeSwitcherLabels = {
    trigger: "Change scope",
    search: "Search scopes",
    searchPlaceholder: "Search, e.g. ch fr",
    recent: "Recent",
    noResults: "No matching scope",
    back: "All levels",
    changed: "Changed",
    apply: "Switch",
    applyScope: (scope) => `Switch to ${scope}`,
    close: "Close",
};

// Below this width a popup has no room for a column per dimension, so the picker fills the screen
const fullscreenQuery = "(width < 600px)";

const separator = " · ";
const maxSearchResults = 30;
// The trigger names as many dimensions on phones; the picker shows all of them
const compactDimensionCount = 2;

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type ScopeSwitcherOwnerState = {
    searchable: boolean;
    /** Whether the picker fills the screen and lists the dimensions as levels, on phones. */
    fullscreen: boolean;
};

export interface ScopeSwitcherProps extends Omit<HTMLAttributes<HTMLButtonElement>, "className" | "children" | "onChange"> {
    /** Two or three dimensions, e.g. country and language. */
    dimensions: ScopeSwitcherDimension[];
    /** The selected option's value per dimension, in the order of `dimensions`. */
    value: string[];
    /** Called with the new scope. The app then reloads the content in place. */
    onChange: (value: string[]) => void;
    /** Whether the picker is open. */
    open: boolean;
    /** Called when the picker opens or closes. */
    onOpenChange: (open: boolean) => void;
    /** Recently used scopes, listed at the bottom for a quick switch. */
    recent?: string[][];
    /**
     * Shows a search across all dimensions above them, e.g. "ch fr" finds Switzerland · French. Picking a result closes the picker.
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

function matchesQuery(combo: ScopeSwitcherOption[], terms: string[]) {
    const words = combo.flatMap((option) => [option.label, option.shortLabel ?? "", option.value].map((word) => word.toLowerCase()));
    return terms.every((term) => words.some((word) => word.startsWith(term)));
}

/**
 * Picks the global scope, e.g. country · language: a search across all dimensions, a column per dimension, and the recently used
 * scopes. On phones, where the columns don't fit, it fills the screen: it lists every dimension with its current option, and one button
 * applies all changes together.
 */
export const ScopeSwitcher = forwardRef<HTMLButtonElement, ScopeSwitcherProps>(function ScopeSwitcher(
    {
        dimensions,
        value,
        onChange,
        open,
        onOpenChange,
        recent,
        searchable = true,
        placement = "bottom-end",
        labels: labelsProp,
        className,
        ...restProps
    },
    ref,
) {
    const labels = { ...defaultLabels, ...labelsProp };
    const narrow = useMediaQuery(fullscreenQuery);
    const ownerState: ScopeSwitcherOwnerState = { searchable, fullscreen: narrow && dimensions.length > 1 };
    const [query, setQuery] = useState("");
    // The dimension whose options the fullscreen picker shows; without one it shows all dimensions
    const [level, setLevel] = useState<number | null>(null);
    // The options picked in the fullscreen picker but not applied yet, by the dimension's index
    const [picks, setPicks] = useState<Record<number, string>>({});
    const draft = dimensions.map((_, index) => picks[index] ?? value[index]);
    const draftChanged = draft.some((optionValue, index) => optionValue !== value[index]);
    const [wasOpen, setWasOpen] = useState(open);
    const [wasFullscreen, setWasFullscreen] = useState(ownerState.fullscreen);
    const triggerRef = useRef<HTMLButtonElement>(null);
    useImperativeHandle(ref, () => triggerRef.current as HTMLButtonElement);
    const drawerRef = useRef<HTMLDivElement>(null);
    const levelsRef = useRef<HTMLDivElement>(null);
    const optionsRef = useRef<HTMLDivElement>(null);
    const previousLevel = useRef(level);
    const columnId = useId();
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    const results =
        terms.length > 0
            ? combinations(dimensions)
                  .filter((combo) => matchesQuery(combo, terms))
                  .slice(0, maxSearchResults)
            : [];

    function pick(nextValue: string[]) {
        onChange(nextValue);
        onOpenChange(false);
    }

    // Resets when the picker opens, not when it closes, so the content doesn't change while the closing picker is still visible
    if (open !== wasOpen) {
        setWasOpen(open);
        if (open) {
            setQuery("");
            setLevel(null);
            setPicks({});
        }
    }

    // The popover applies each pick at once, so picks left from the fullscreen picker would override them after the window narrows again
    if (ownerState.fullscreen !== wasFullscreen) {
        setWasFullscreen(ownerState.fullscreen);
        setLevel(null);
        setPicks({});
    }

    // A level replaces the content, so the focus moves to its options, and back to the level it came from
    useEffect(() => {
        if (level != null) {
            const options = optionsRef.current;
            (options?.querySelector<HTMLElement>('[aria-current="true"]') ?? options?.querySelector<HTMLElement>("button"))?.focus();
        } else if (previousLevel.current != null) {
            levelsRef.current?.querySelectorAll<HTMLElement>("button")[previousLevel.current]?.focus();
        }
        previousLevel.current = level;
    }, [level]);

    function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === "Enter" && results.length > 0) {
            event.preventDefault();
            pick(results[0].map((option) => option.value));
        }
    }

    const longText = scopeText(dimensions, value, false);

    const compactStart = Math.max(dimensions.length - compactDimensionCount, 0);
    const compactLeadingText = scopeText(dimensions.slice(0, compactStart), value, true);

    // The popover adds these to its trigger itself
    const drawerTriggerProps: ButtonHTMLAttributes<HTMLButtonElement> = {
        "aria-haspopup": "dialog",
        "aria-expanded": open,
        onClick: (event) => {
            restProps.onClick?.(event);
            onOpenChange(true);
        },
    };
    const trigger = (
        <button
            type="button"
            aria-label={`${labels.trigger}: ${longText}`}
            {...restProps}
            {...(ownerState.fullscreen ? drawerTriggerProps : undefined)}
            ref={triggerRef}
            data-searchable={ownerState.searchable ? "" : undefined}
            data-fullscreen={ownerState.fullscreen ? "" : undefined}
            className={clsx(styles.root, className)}
        >
            <Icon name="globe" className={styles.icon} />
            <span className={styles.text}>
                <span className={styles.longText}>{longText}</span>
                <span className={styles.shortText}>
                    {compactLeadingText !== "" && (
                        <span className={styles.leadingText}>
                            {compactLeadingText}
                            {separator}
                        </span>
                    )}
                    {scopeText(dimensions.slice(compactStart), value.slice(compactStart), true)}
                </span>
            </span>
            <Icon name="chevron-down" className={styles.chevron} />
        </button>
    );

    const search = ownerState.searchable && (
        <Field label={labels.search} prefix={<Icon name="search" />} size={ownerState.fullscreen ? "default" : "small"} className={styles.search}>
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
    );

    const searchResults = (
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
    );

    const showRecent = recent != null && recent.length > 0 && terms.length === 0;

    if (ownerState.fullscreen) {
        const levelDimension = level != null ? dimensions[level] : undefined;
        return (
            <>
                {trigger}
                <TopBarContextReset>
                    <Drawer
                        ref={drawerRef}
                        modal
                        // Not the search field, whose on-screen keyboard would cover the levels
                        initialFocus={drawerRef}
                        finalFocus={triggerRef}
                        open={open}
                        onOpenChange={onOpenChange}
                        title={levelDimension?.label ?? labels.trigger}
                        labels={{ close: labels.close }}
                        className={styles.drawer}
                        slotProps={{ body: { className: styles.drawerBody } }}
                        footer={
                            levelDimension == null && terms.length === 0 ? (
                                <Button className={styles.apply} disabled={!draftChanged} onClick={() => pick(draft)}>
                                    {draftChanged ? labels.applyScope(scopeText(dimensions, draft, dimensions.length > 2)) : labels.apply}
                                </Button>
                            ) : undefined
                        }
                    >
                        {levelDimension != null && level != null ? (
                            <>
                                <button type="button" className={styles.back} onClick={() => setLevel(null)}>
                                    <Icon name="chevron-left" />
                                    {labels.back}
                                </button>
                                <div ref={optionsRef} role="group" aria-label={levelDimension.label} className={styles.levelOptions}>
                                    {levelDimension.options.map((option) => (
                                        <button
                                            key={option.value}
                                            type="button"
                                            className={styles.option}
                                            aria-current={option.value === draft[level] ? "true" : undefined}
                                            onClick={() => {
                                                setPicks({ ...picks, [level]: option.value });
                                                setLevel(null);
                                            }}
                                        >
                                            <span className={styles.optionLabel}>{option.label}</span>
                                            {option.value === draft[level] ? (
                                                <Icon name="check" />
                                            ) : (
                                                option.shortLabel != null && <span className={styles.optionShortLabel}>{option.shortLabel}</span>
                                            )}
                                        </button>
                                    ))}
                                </div>
                            </>
                        ) : (
                            <>
                                {search}
                                {terms.length > 0 ? (
                                    searchResults
                                ) : (
                                    <div ref={levelsRef} className={styles.levels}>
                                        {dimensions.map((dimension, index) => (
                                            <button key={dimension.key} type="button" className={styles.level} onClick={() => setLevel(index)}>
                                                <span className={styles.levelText}>
                                                    <span className={styles.levelLabel}>{dimension.label}</span>
                                                    <span className={styles.levelValue}>{optionOf(dimension, draft[index])?.label}</span>
                                                </span>
                                                {draft[index] !== value[index] && (
                                                    <Chip variant="outlined" color="info" size="small">
                                                        {labels.changed}
                                                    </Chip>
                                                )}
                                                <Icon name="chevron-right" className={styles.levelIcon} />
                                            </button>
                                        ))}
                                    </div>
                                )}
                                {showRecent && (
                                    <div role="group" aria-labelledby={`${columnId}-recent`}>
                                        <span id={`${columnId}-recent`} className={styles.recentHeading}>
                                            {labels.recent}
                                        </span>
                                        <div className={styles.levels}>
                                            {recent.map((recentValue) => (
                                                <button
                                                    key={recentValue.join("/")}
                                                    type="button"
                                                    className={styles.recentRow}
                                                    onClick={() => pick(recentValue)}
                                                >
                                                    <Icon name="clock" className={styles.levelIcon} />
                                                    {scopeText(dimensions, recentValue, false)}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </Drawer>
                </TopBarContextReset>
            </>
        );
    }

    return (
        <Popover
            open={open}
            onOpenChange={onOpenChange}
            placement={placement}
            className={styles.popup}
            style={{ "--dextinity-scope-switcher-columns": dimensions.length }}
            trigger={trigger}
        >
            {search}
            {terms.length > 0 ? (
                searchResults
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
                                onValueChange={(optionValue) => onChange(value.map((current, i) => (i === index ? String(optionValue) : current)))}
                                className={styles.columnOptions}
                            >
                                {dimension.options.map((option) => (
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
            {showRecent && (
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
