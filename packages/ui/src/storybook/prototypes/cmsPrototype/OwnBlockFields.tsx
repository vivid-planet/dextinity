import type { CSSProperties } from "react";

import { Field } from "../../../components/field/Field";
import { Icon } from "../../../components/icon/Icon";
import { Input } from "../../../components/input/Input";
import { SegmentedControl } from "../../../components/segmentedControl/SegmentedControl";
import { Slider } from "../../../components/slider/Slider";
import type { LibraryAsset } from "./assetLibrary/assetLibraryData";
import { ButtonIconPicker } from "./ButtonIconPicker";
import { buttonVariants, linkPrefix } from "./callToActionBlock";
import styles from "./cmsPrototype.module.scss";
import { columnCount, columnLayouts } from "./columnsBlock";
import { changeGroupBackground, groupBackgrounds, groupMedia, groupMediaPrefix, hasGroupMedia, isInverted, overlayRange } from "./contentGroupBlock";
import { pickFields, prefixFields } from "./fieldPrefix";
import { LinkFields, useAnchorNameNote } from "./LinkFields";
import { mediaFieldsFor } from "./mediaBlock";
import { MediaBlockFields } from "./MediaBlockFields";
import { PreviewSelect } from "./PreviewSelect";

interface OwnFieldsProps {
    id: string;
    fields: Record<string, string>;
    /** The wrong values by field key, once they should be shown. */
    errors: Record<string, string>;
    showErrors?: boolean;
    onChange: (fields: Record<string, string>) => void;
    /** Changes several fields at once, with a toast to undo it. */
    onChangeUndoable: (fields: Record<string, string>, message: string) => void;
    dragAsset: LibraryAsset | null;
}

export function ContentGroupFields({ id, fields, errors, showErrors = false, onChange, onChangeUndoable, dragAsset }: OwnFieldsProps) {
    const media = groupMedia(fields);
    const changeMedia = (changed: Record<string, string>) => ({ ...fields, ...prefixFields(changed, groupMediaPrefix) });
    const overlay = Number(fields.overlay);
    const nameNote = useAnchorNameNote(id, fields.anchorName);
    return (
        <>
            <Field
                label="Background"
                description={
                    fields.backgroundColor === "media" && !hasGroupMedia(fields)
                        ? "Without an image or video, the website shows Background 1."
                        : isInverted(fields)
                          ? "The blocks inside are shown in their inverted look, with light text."
                          : undefined
                }
            >
                <PreviewSelect
                    name={`${id}-background`}
                    value={fields.backgroundColor}
                    onChange={(backgroundColor) => onChange(changeGroupBackground(fields, backgroundColor))}
                    options={groupBackgrounds.map(({ value, label }) => ({
                        value,
                        label,
                        sample: (
                            <span className={styles.backgroundSample} data-background={value}>
                                {value === "media" ? <Icon name="image" /> : "Aa"}
                            </span>
                        ),
                    }))}
                />
            </Field>
            {fields.backgroundColor === "media" && (
                <>
                    <MediaBlockFields
                        id={`${id}-media`}
                        isBackground
                        fields={media}
                        showErrors={showErrors}
                        dragAsset={dragAsset}
                        onChange={(changed) => onChange(changeMedia(changed))}
                        onDropMedia={(asset) => onChangeUndoable(changeMedia({ ...media, ...mediaFieldsFor(asset) }), `“${asset.name}” chosen`)}
                        onMoveVideo={(changed, message) => onChangeUndoable(changeMedia(changed), message)}
                    />
                    <Field label="Overlay" layout="group" description="Darkens the image or video, so the text on it is easier to read.">
                        <span className={styles.overlaySlider}>
                            <Slider
                                aria-label="Overlay"
                                {...overlayRange}
                                value={overlay}
                                onChange={(value) => onChange({ ...fields, overlay: String(value) })}
                            />
                            <output>{overlay} %</output>
                        </span>
                    </Field>
                </>
            )}
            <Field
                label="Anchor name"
                description="Optional: a readable end of the URL, e.g. #contact. Links can lead to this group without one, too."
                state={errors.anchorName != null ? "error" : nameNote != null ? "warning" : "default"}
                validationMessage={errors.anchorName ?? nameNote}
            >
                <Input
                    name={`${id}-anchorName`}
                    autoComplete="off"
                    value={fields.anchorName}
                    onChange={(event) => onChange({ ...fields, anchorName: event.target.value })}
                />
            </Field>
        </>
    );
}

export function ColumnsFields({
    id,
    fields,
    unusedBlockCount,
    onChange,
}: Pick<OwnFieldsProps, "id" | "fields" | "onChange"> & {
    /** The blocks in the second column while the layout has just one. */
    unusedBlockCount: number;
}) {
    return (
        <Field
            label="Layout"
            description={
                columnCount(fields.layout) === 1 && unusedBlockCount > 0
                    ? `The second column has ${unusedBlockCount === 1 ? "1 block" : `${unusedBlockCount} blocks`}. They stay saved and come back with two columns.`
                    : undefined
            }
        >
            <PreviewSelect
                name={`${id}-layout`}
                value={fields.layout}
                onChange={(layout) => onChange({ ...fields, layout })}
                options={columnLayouts.map(({ value, label, tracks }) => ({
                    value,
                    label,
                    group: columnCount(value) === 1 ? "One column" : "Two columns",
                    sample: (
                        <span className={styles.layoutSample}>
                            {tracks.map((track, index) => (
                                <span key={index} data-column={index % 2 === 1 ? "" : undefined} style={{ flexGrow: track } as CSSProperties} />
                            ))}
                        </span>
                    ),
                }))}
            />
        </Field>
    );
}

export function CallToActionFields({
    id,
    fields,
    showErrors = false,
    onChange,
    isInverted: isShownInverted = false,
}: OwnFieldsProps & {
    /** Whether the button is inside a dark content group. */
    isInverted?: boolean;
}) {
    return (
        <>
            <Field label="Text">
                <Input
                    name={`${id}-text`}
                    data-needed=""
                    value={fields.text}
                    onChange={(event) => onChange({ ...fields, text: event.target.value })}
                />
            </Field>
            <LinkFields
                id={`${id}-link`}
                fields={pickFields(fields, linkPrefix)}
                showErrors={showErrors}
                onChange={(link) => onChange({ ...fields, ...prefixFields(link, linkPrefix) })}
            />
            <Field label="Look">
                <PreviewSelect
                    name={`${id}-variant`}
                    isInverted={isShownInverted}
                    value={fields.variant}
                    onChange={(variant) => onChange({ ...fields, variant })}
                    options={buttonVariants.map(({ value, label }) => ({
                        value,
                        label,
                        sample: (
                            <span className={styles.siteButton} data-variant={value}>
                                Button
                            </span>
                        ),
                    }))}
                />
            </Field>
            <div className={styles.fieldRow}>
                <Field label="Icon" layout="group">
                    <ButtonIconPicker value={fields.icon} onChange={(icon) => onChange({ ...fields, icon })} />
                </Field>
                {fields.icon !== "none" && (
                    <Field label="Icon position" layout="group">
                        <SegmentedControl
                            aria-label="Icon position"
                            value={fields.iconPosition}
                            onChange={(iconPosition) => onChange({ ...fields, iconPosition })}
                            options={[
                                { value: "Left", label: "Left" },
                                { value: "Right", label: "Right" },
                            ]}
                        />
                    </Field>
                )}
            </div>
        </>
    );
}
