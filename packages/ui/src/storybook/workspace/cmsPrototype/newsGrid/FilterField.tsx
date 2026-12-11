import { clsx } from "clsx";
import { type KeyboardEvent, type ReactNode, useId, useRef, useState } from "react";

import { Icon } from "../../../../components/icon/Icon";
import { KeyboardShortcut } from "../../../../components/keyboardShortcut/KeyboardShortcut";
import { useKeyboardShortcut } from "../../../../components/keyboardShortcut/useKeyboardShortcut";
import styles from "./FilterField.module.scss";
import { describeCondition, type FilterCondition, type FilterFieldId, filterFields, findFilterField } from "./newsViews";

type Mode = { kind: "fields" } | { kind: "values"; fieldId: FilterFieldId };

type Suggestion =
    | { kind: "search"; id: string; text: string }
    | { kind: "field"; id: string; fieldId: FilterFieldId }
    | { kind: "value"; id: string; fieldId: FilterFieldId; value: string };

export interface FilterFieldProps {
    filters: FilterCondition[];
    onFiltersChange: (filters: FilterCondition[]) => void;
    search: string;
    onSearchChange: (search: string) => void;
    /** Shown at the end of the field. Leave it out when the count is visible elsewhere, e.g. in the tabs of the views. */
    resultCount?: number;
    /** Controls at the end of the field, e.g. the sorting. */
    endActions?: ReactNode;
}

function toggleValue(filters: FilterCondition[], fieldId: FilterFieldId, value: string) {
    const existing = filters.find((condition) => condition.fieldId === fieldId);
    if (existing == null) {
        return [...filters, { fieldId, values: [value] }];
    }
    const values = existing.values.includes(value) ? existing.values.filter((candidate) => candidate !== value) : [...existing.values, value];
    return values.length === 0
        ? filters.filter((condition) => condition !== existing)
        : filters.map((condition) => (condition === existing ? { fieldId, values } : condition));
}

/**
 * A search field that also filters: it suggests the fields to filter by and, as soon as something is typed, the matching values of
 * all fields, so "press" leads straight to "Category is Press". Each condition becomes a token in the field.
 */
export function FilterField({ filters, onFiltersChange, search, onSearchChange, resultCount, endActions }: FilterFieldProps) {
    const id = useId();
    const inputRef = useRef<HTMLInputElement>(null);
    const [open, setOpen] = useState(false);
    const [mode, setMode] = useState<Mode>({ kind: "fields" });
    const [text, setText] = useState("");
    const [activeIndex, setActiveIndex] = useState(0);

    useKeyboardShortcut("/", () => inputRef.current?.focus());

    const query = text.trim().toLowerCase();
    const suggestions: Suggestion[] =
        mode.kind === "values"
            ? findFilterField(mode.fieldId)
                  .options.filter((option) => option.label.toLowerCase().includes(query))
                  .map((option) => ({ kind: "value", id: `${mode.fieldId}-${option.value}`, fieldId: mode.fieldId, value: option.value }))
            : [
                  ...(query !== "" ? [{ kind: "search" as const, id: "search", text: text.trim() }] : []),
                  ...filterFields
                      .filter((field) => field.label.toLowerCase().includes(query))
                      .map((field) => ({ kind: "field" as const, id: field.id, fieldId: field.id })),
                  ...(query !== ""
                      ? filterFields.flatMap((field) =>
                            field.options
                                .filter((option) => option.label.toLowerCase().includes(query))
                                .map((option) => ({
                                    kind: "value" as const,
                                    id: `${field.id}-${option.value}`,
                                    fieldId: field.id,
                                    value: option.value,
                                })),
                        )
                      : []),
              ];
    const activeSuggestion = suggestions[Math.min(activeIndex, suggestions.length - 1)];

    function changeMode(nextMode: Mode) {
        setMode(nextMode);
        setText("");
        setActiveIndex(0);
    }

    function choose(suggestion: Suggestion) {
        switch (suggestion.kind) {
            case "search":
                onSearchChange(suggestion.text);
                changeMode({ kind: "fields" });
                setOpen(false);
                break;
            case "field":
                changeMode({ kind: "values", fieldId: suggestion.fieldId });
                break;
            case "value":
                onFiltersChange(toggleValue(filters, suggestion.fieldId, suggestion.value));
                if (mode.kind === "fields") {
                    changeMode({ kind: "fields" });
                }
                break;
        }
        inputRef.current?.focus();
    }

    function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setOpen(true);
            const step = event.key === "ArrowDown" ? 1 : -1;
            setActiveIndex((index) => (Math.min(index, suggestions.length - 1) + step + suggestions.length) % Math.max(suggestions.length, 1));
        } else if (event.key === "Enter" && open && activeSuggestion != null) {
            event.preventDefault();
            choose(activeSuggestion);
        } else if (event.key === "Escape") {
            if (mode.kind === "values") {
                event.preventDefault();
                changeMode({ kind: "fields" });
            } else if (open) {
                event.preventDefault();
                setOpen(false);
            }
        } else if (event.key === "Backspace" && text === "") {
            if (mode.kind === "values") {
                changeMode({ kind: "fields" });
            } else if (search !== "") {
                onSearchChange("");
            } else if (filters.length > 0) {
                onFiltersChange(filters.slice(0, -1));
            }
        }
    }

    const selectedValues = mode.kind === "values" ? (filters.find((condition) => condition.fieldId === mode.fieldId)?.values ?? []) : [];
    const listId = `${id}-list`;
    const optionId = (suggestion: Suggestion) => `${id}-${suggestion.id}`;
    const placeholder =
        mode.kind === "values"
            ? `${findFilterField(mode.fieldId).label}: choose one or more…`
            : filters.length > 0 || search !== ""
              ? "Filter further or search…"
              : "Search or filter, e.g. “Press” or “Status”";

    return (
        <div
            className={styles.root}
            role="search"
            onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) {
                    setOpen(false);
                    changeMode({ kind: "fields" });
                }
            }}
        >
            <div className={styles.field} onClick={() => inputRef.current?.focus()}>
                <Icon name="search" className={styles.searchIcon} />
                {filters.map((condition) => {
                    const { field, values } = describeCondition(condition);
                    return (
                        <span key={condition.fieldId} className={styles.token}>
                            <button
                                type="button"
                                className={styles.tokenLabel}
                                aria-label={`${field} is ${values}, change`}
                                onClick={(event) => {
                                    event.stopPropagation();
                                    changeMode({ kind: "values", fieldId: condition.fieldId });
                                    setOpen(true);
                                    inputRef.current?.focus();
                                }}
                            >
                                <span className={styles.tokenField}>{field}</span> is <strong>{values}</strong>
                            </button>
                            <button
                                type="button"
                                className={styles.tokenRemove}
                                aria-label={`Remove filter ${field}`}
                                onClick={(event) => {
                                    event.stopPropagation();
                                    onFiltersChange(filters.filter((candidate) => candidate !== condition));
                                }}
                            >
                                <Icon name="close" />
                            </button>
                        </span>
                    );
                })}
                {search !== "" && (
                    <span className={styles.token}>
                        <span className={styles.tokenLabel}>
                            <span className={styles.tokenField}>Contains</span> <strong>“{search}”</strong>
                        </span>
                        <button
                            type="button"
                            className={styles.tokenRemove}
                            aria-label="Remove search"
                            onClick={(event) => {
                                event.stopPropagation();
                                onSearchChange("");
                            }}
                        >
                            <Icon name="close" />
                        </button>
                    </span>
                )}
                {mode.kind === "values" && !filters.some((condition) => condition.fieldId === mode.fieldId) && (
                    <span className={clsx(styles.token, styles.pendingToken)}>
                        <span className={styles.tokenLabel}>
                            <span className={styles.tokenField}>{findFilterField(mode.fieldId).label}</span> is
                        </span>
                    </span>
                )}
                <input
                    ref={inputRef}
                    className={styles.input}
                    role="combobox"
                    aria-label="Search and filter news"
                    aria-expanded={open}
                    aria-controls={listId}
                    aria-autocomplete="list"
                    aria-activedescendant={open && activeSuggestion != null ? optionId(activeSuggestion) : undefined}
                    autoComplete="off"
                    placeholder={placeholder}
                    value={text}
                    onChange={(event) => {
                        setText(event.target.value);
                        setActiveIndex(0);
                        setOpen(true);
                    }}
                    onFocus={() => setOpen(true)}
                    onClick={() => setOpen(true)}
                    onKeyDown={onKeyDown}
                />
                {(filters.length > 0 || search !== "") && (
                    <button
                        type="button"
                        className={styles.clear}
                        onClick={(event) => {
                            event.stopPropagation();
                            onFiltersChange([]);
                            onSearchChange("");
                        }}
                    >
                        Clear
                    </button>
                )}
                {endActions != null && (
                    // Clicks in the menus of the actions bubble through their portals and would focus the input
                    <div className={styles.endActions} onClick={(event) => event.stopPropagation()}>
                        {endActions}
                    </div>
                )}
            </div>
            {resultCount != null && (
                <span className={styles.count} role="status">
                    {resultCount === 1 ? "1 result" : `${resultCount} results`}
                </span>
            )}
            <div className={styles.popup} hidden={!open}>
                <div className={styles.popupTitle} id={`${listId}-title`}>
                    {mode.kind === "values"
                        ? `${findFilterField(mode.fieldId).label} – choose one or more`
                        : query === ""
                          ? "Filter by"
                          : "Suggestions"}
                </div>
                <ul
                    id={listId}
                    role="listbox"
                    aria-labelledby={`${listId}-title`}
                    aria-multiselectable={mode.kind === "values" ? true : undefined}
                    className={styles.list}
                >
                    {suggestions.map((suggestion) => {
                        const active = suggestion === activeSuggestion;
                        const checked = suggestion.kind === "value" && mode.kind === "values" ? selectedValues.includes(suggestion.value) : undefined;
                        return (
                            <li
                                key={suggestion.id}
                                id={optionId(suggestion)}
                                role="option"
                                aria-selected={checked ?? active}
                                data-active={active ? "" : undefined}
                                className={styles.option}
                                onMouseDown={(event) => event.preventDefault()}
                                onMouseMove={() => setActiveIndex(suggestions.indexOf(suggestion))}
                                onClick={() => choose(suggestion)}
                            >
                                <SuggestionContent suggestion={suggestion} checked={checked} />
                                {active && <KeyboardShortcut shortcut="Enter" className={styles.optionShortcut} />}
                            </li>
                        );
                    })}
                    {suggestions.length === 0 && <li className={styles.noMatch}>Nothing matches “{text}”</li>}
                </ul>
                <div className={styles.hints} aria-hidden>
                    <span>
                        <KeyboardShortcut shortcut="ArrowUp" /> <KeyboardShortcut shortcut="ArrowDown" /> choose
                    </span>
                    <span>
                        <KeyboardShortcut shortcut="Enter" /> {mode.kind === "values" ? "select or deselect" : "apply"}
                    </span>
                    <span>
                        <KeyboardShortcut shortcut="Backspace" /> {mode.kind === "values" ? "back" : "remove last filter"}
                    </span>
                    <span>
                        <KeyboardShortcut shortcut="Escape" /> {mode.kind === "values" ? "done" : "close"}
                    </span>
                </div>
            </div>
        </div>
    );
}

function SuggestionContent({ suggestion, checked }: { suggestion: Suggestion; checked: boolean | undefined }) {
    if (suggestion.kind === "search") {
        return (
            <>
                <Icon name="search" className={styles.optionIcon} />
                <span className={styles.optionLabel}>
                    Search for <strong>“{suggestion.text}”</strong>
                </span>
                <span className={styles.optionMeta}>Title and teaser</span>
            </>
        );
    }
    const field = findFilterField(suggestion.fieldId);
    if (suggestion.kind === "field") {
        return (
            <>
                <Icon name={field.icon} className={styles.optionIcon} />
                <span className={styles.optionLabel}>{field.label} …</span>
                <span className={styles.optionMeta}>{field.options.length} values</span>
            </>
        );
    }
    const label = field.options.find((option) => option.value === suggestion.value)?.label;
    return checked != null ? (
        <>
            <span className={styles.check} data-checked={checked ? "" : undefined} aria-hidden>
                {checked && <Icon name="check" />}
            </span>
            <span className={styles.optionLabel}>{label}</span>
        </>
    ) : (
        <>
            <Icon name={field.icon} className={styles.optionIcon} />
            <span className={styles.optionLabel}>
                {field.label} is <strong>{label}</strong>
            </span>
        </>
    );
}
