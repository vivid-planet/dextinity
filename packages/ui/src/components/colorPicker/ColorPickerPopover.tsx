"use client";

import { Popover as BasePopover } from "@base-ui/react/popover";
import { type KeyboardEvent, type PointerEvent, type RefObject, useRef, useState } from "react";

import { popupCollisionPadding } from "../../utils/popupCollisionPadding";
import { useThemePortalContainer } from "../../utils/themePortalContainer";
import { usePopupTabOut } from "../datePicker/usePopupTabOut";
import { FieldContextReset } from "../field/fieldContext";
import type { ColorPickerLabels, ColorPickerPreset } from "./ColorPicker";
import styles from "./ColorPicker.module.scss";
import { hexToHsv, type HsvColor, hsvToHex, normalizeHexColor } from "./colorValues";

const colorWithoutValue: HsvColor = { hue: 0, saturation: 0, brightness: 100 };
const maxHue = 359;

function clamp(value: number, max: number) {
    return Math.min(max, Math.max(0, value));
}

/** The pointer's position in the element, as fractions from 0 to 1 from the left and from the top. */
function pointerFraction(event: PointerEvent<HTMLElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
        return null;
    }
    return { x: clamp((event.clientX - rect.left) / rect.width, 1), y: clamp((event.clientY - rect.top) / rect.height, 1) };
}

/** Pointer handlers that call `onMove` on press and while dragging, and focus the thumb, so the keyboard continues from there. */
function usePointerDrag(onMove: (fraction: { x: number; y: number }) => void, thumbRef: RefObject<HTMLElement | null>) {
    return {
        onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
            if (event.button !== 0) {
                return;
            }
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            thumbRef.current?.focus({ preventScroll: true });
            const fraction = pointerFraction(event);
            if (fraction != null) {
                onMove(fraction);
            }
        },
        onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
            if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
                return;
            }
            const fraction = pointerFraction(event);
            if (fraction != null) {
                onMove(fraction);
            }
        },
    };
}

interface ColorControlProps {
    hsv: HsvColor;
    onChange: (hsv: HsvColor) => void;
    labels: ColorPickerLabels;
}

function ColorArea({ hsv, onChange, labels }: ColorControlProps) {
    const thumbRef = useRef<HTMLSpanElement>(null);
    const pointer = usePointerDrag(({ x, y }) => onChange({ ...hsv, saturation: x * 100, brightness: (1 - y) * 100 }), thumbRef);

    const onKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
        const step = event.shiftKey ? 10 : 1;
        const saturation = Math.round(hsv.saturation);
        const brightness = Math.round(hsv.brightness);
        const moves: Record<string, Partial<HsvColor>> = {
            ArrowLeft: { saturation: saturation - step },
            ArrowRight: { saturation: saturation + step },
            ArrowUp: { brightness: brightness + step },
            ArrowDown: { brightness: brightness - step },
            PageUp: { brightness: brightness + 10 },
            PageDown: { brightness: brightness - 10 },
            Home: { saturation: 0 },
            End: { saturation: 100 },
        };
        const move = moves[event.key];
        if (move == null) {
            return;
        }
        event.preventDefault();
        const next = { ...hsv, ...move };
        onChange({ ...next, saturation: clamp(next.saturation, 100), brightness: clamp(next.brightness, 100) });
    };

    return (
        <div
            {...pointer}
            className={styles.area}
            style={{
                "--dextinity-color-picker-hue": hsv.hue,
                "--dextinity-color-picker-saturation": `${hsv.saturation}%`,
                "--dextinity-color-picker-brightness": `${hsv.brightness}%`,
            }}
        >
            <span
                ref={thumbRef}
                className={styles.areaThumb}
                role="slider"
                tabIndex={0}
                data-focus-target=""
                aria-label={labels.colorArea}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(hsv.saturation)}
                aria-valuetext={labels.colorAreaValueText(hsv)}
                onKeyDown={onKeyDown}
            />
        </div>
    );
}

function HueSlider({ hsv, onChange, labels }: ColorControlProps) {
    const thumbRef = useRef<HTMLSpanElement>(null);
    const pointer = usePointerDrag(({ x }) => onChange({ ...hsv, hue: x * maxHue }), thumbRef);

    const onKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
        const step = event.shiftKey ? 10 : 1;
        const hue = Math.round(hsv.hue);
        const targets: Record<string, number> = {
            ArrowLeft: hue - step,
            ArrowDown: hue - step,
            ArrowRight: hue + step,
            ArrowUp: hue + step,
            PageDown: hue - 10,
            PageUp: hue + 10,
            Home: 0,
            End: maxHue,
        };
        const target = targets[event.key];
        if (target == null) {
            return;
        }
        event.preventDefault();
        onChange({ ...hsv, hue: clamp(target, maxHue) });
    };

    return (
        <div {...pointer} className={styles.hue} style={{ "--dextinity-color-picker-hue-position": `${(hsv.hue / maxHue) * 100}%` }}>
            <span
                ref={thumbRef}
                className={styles.hueThumb}
                role="slider"
                tabIndex={0}
                aria-label={labels.hue}
                aria-orientation="horizontal"
                aria-valuemin={0}
                aria-valuemax={maxHue}
                aria-valuenow={Math.round(hsv.hue)}
                aria-valuetext={labels.hueValueText(hsv.hue)}
                onKeyDown={onKeyDown}
            />
        </div>
    );
}

function readPresets(presets: ReadonlyArray<string | ColorPickerPreset>) {
    return presets.flatMap((preset) => {
        const { value, label } = typeof preset === "string" ? { value: preset, label: undefined } : preset;
        const color = normalizeHexColor(value);
        return color == null ? [] : [{ color, label: label ?? color }];
    });
}

interface ColorPickerPopoverProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    disabled: boolean;
    /** The element focused when the picker closes, usually the text input. */
    finalFocus: RefObject<HTMLElement | null>;
    /** The id of the field's label, which names the popup. */
    labelledBy: string | undefined;
    color: string | null;
    /** Called while the area or the hue slider changes the color; the picker stays open. */
    onColorChange: (color: string) => void;
    /** Called when a preset or "No color" is chosen; the picker closes. */
    onPick: (color: string | null) => void;
    presets: ReadonlyArray<string | ColorPickerPreset> | undefined;
    clearable: boolean;
    labels: ColorPickerLabels;
}

/**
 * The swatch button at the start of the color field and the picker it opens, placed below the whole field box.
 */
export function ColorPickerPopover({
    open,
    onOpenChange,
    disabled,
    finalFocus,
    labelledBy,
    color,
    onColorChange,
    onPick,
    presets = [],
    clearable,
    labels,
}: ColorPickerPopoverProps) {
    const { anchor, anchorRef, container } = useThemePortalContainer<HTMLButtonElement>();
    const fieldBox = anchor?.parentElement ?? null;
    const popupRef = useRef<HTMLDivElement>(null);
    const tabOut = usePopupTabOut({ trigger: anchor, finalFocus, onClose: () => onOpenChange(false) });

    // A gray or black loses its hue in hex, so the picker keeps its own HSV while the color it sent comes back
    const [hsv, setHsv] = useState<HsvColor>(() => (color == null ? colorWithoutValue : hexToHsv(color)));
    const [shownColor, setShownColor] = useState(color);
    if (color !== shownColor) {
        setShownColor(color);
        if (color != null && color !== hsvToHex(hsv)) {
            setHsv(hexToHsv(color));
        }
    }
    const changeHsv = (next: HsvColor) => {
        setHsv(next);
        const nextColor = hsvToHex(next);
        setShownColor(nextColor);
        if (nextColor !== color) {
            onColorChange(nextColor);
        }
    };

    const presetColors = readPresets(presets);

    return (
        <BasePopover.Root open={open} onOpenChange={(nextOpen) => onOpenChange(nextOpen)}>
            <BasePopover.Trigger
                ref={anchorRef}
                type="button"
                className={styles.trigger}
                aria-label={labels.openPicker}
                disabled={disabled}
                data-empty={color == null ? "" : undefined}
                style={color == null ? undefined : { "--dextinity-color-picker-color": color }}
            />
            <BasePopover.Portal container={container}>
                <FieldContextReset>
                    <BasePopover.Positioner
                        className={styles.positioner}
                        anchor={fieldBox}
                        side="bottom"
                        align="start"
                        sideOffset={6}
                        collisionPadding={popupCollisionPadding}
                    >
                        <BasePopover.Popup
                            ref={popupRef}
                            className={styles.popup}
                            aria-labelledby={labelledBy}
                            onKeyDown={tabOut.onKeyDown}
                            initialFocus={() => popupRef.current?.querySelector<HTMLElement>("[data-focus-target]") ?? true}
                            finalFocus={tabOut.finalFocus}
                        >
                            <ColorArea hsv={hsv} onChange={changeHsv} labels={labels} />
                            <HueSlider hsv={hsv} onChange={changeHsv} labels={labels} />
                            {(clearable || presetColors.length > 0) && (
                                <div role="group" aria-label={labels.presets} className={styles.presets}>
                                    {clearable && (
                                        <button
                                            type="button"
                                            className={styles.preset}
                                            data-empty=""
                                            aria-label={labels.noColor}
                                            aria-pressed={color == null}
                                            onClick={() => onPick(null)}
                                        />
                                    )}
                                    {presetColors.map((preset) => (
                                        <button
                                            key={preset.color}
                                            type="button"
                                            className={styles.preset}
                                            aria-label={preset.label}
                                            aria-pressed={color === preset.color}
                                            style={{ "--dextinity-color-picker-color": preset.color }}
                                            onClick={() => onPick(preset.color)}
                                        />
                                    ))}
                                </div>
                            )}
                        </BasePopover.Popup>
                    </BasePopover.Positioner>
                </FieldContextReset>
            </BasePopover.Portal>
        </BasePopover.Root>
    );
}
