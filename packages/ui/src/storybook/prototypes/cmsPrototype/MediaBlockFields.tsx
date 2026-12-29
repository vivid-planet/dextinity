import { type CSSProperties, type ReactNode, useId, useRef, useState } from "react";

import { Button } from "../../../components/button/Button";
import { Field } from "../../../components/field/Field";
import { Icon } from "../../../components/icon/Icon";
import type { IconName } from "../../../components/icon/iconRegistry";
import { Input } from "../../../components/input/Input";
import { Link } from "../../../components/link/Link";
import { Picker } from "../../../components/picker/Picker";
import { SegmentedControl } from "../../../components/segmentedControl/SegmentedControl";
import { Select } from "../../../components/select/Select";
import { Switch } from "../../../components/switch/Switch";
import { AssetDialog } from "./AssetDialog";
import { useAssetLibrary } from "./assetLibrary/AssetLibraryContext";
import type { LibraryAsset } from "./assetLibrary/assetLibraryData";
import { assetHref, findImage, findVideo, isMediaAsset, takeLibraryAsset } from "./blockAssets";
import type { Asset } from "./cmsData";
import styles from "./cmsPrototype.module.scss";
import {
    activeMediaType,
    aspectRatioLabel,
    aspectRatios,
    changeVideoOption,
    cssAspectRatio,
    mediaSourceKeys,
    type MediaType,
    mediaTypeLabels,
    mediaTypes,
    moveToVideoType,
    previewImageKey,
    suggestedVideoType,
    validateMedia,
    type VideoOption,
    videoOptions,
    type VideoType,
} from "./mediaBlock";

const typeIcons: Record<MediaType, IconName> = { image: "image", damVideo: "video", youTubeVideo: "play", vimeoVideo: "play" };

interface MediaBlockFieldsProps {
    id: string;
    fields: Record<string, string>;
    showErrors: boolean;
    onChange: (fields: Record<string, string>) => void;
    /** The file dragged from the sidebar: it can be dropped on the fields that take it. */
    dragAsset: LibraryAsset | null;
    /** Shows the dropped file in the block, as an image or a video. */
    onDropMedia: (asset: LibraryAsset) => void;
}

/** Marks its content as a place for the dragged file. */
function AssetDropArea({ isPossible, onDrop, children }: { isPossible: boolean; onDrop: () => void; children: ReactNode }) {
    const [isOver, setIsOver] = useState(false);
    return (
        <div
            className={styles.assetDropArea}
            data-drop={isPossible ? (isOver ? "over" : "possible") : undefined}
            onDragOver={(event) => {
                if (isPossible) {
                    event.preventDefault();
                    setIsOver(true);
                }
            }}
            onDragLeave={() => setIsOver(false)}
            onDrop={(event) => {
                if (isPossible) {
                    event.preventDefault();
                    setIsOver(false);
                    onDrop();
                }
            }}
        >
            {children}
        </div>
    );
}

function AssetPicker({
    kind,
    value,
    placeholder,
    onChange,
}: {
    kind: "image" | "video";
    value: Asset | null;
    placeholder: string;
    onChange: (id: string) => void;
}) {
    const { assets } = useAssetLibrary();
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    return (
        <>
            <Picker<Asset>
                value={value}
                renderValue={(asset) => (asset.duration != null ? `${asset.name} · ${asset.duration}` : asset.name)}
                icon={<Icon name={kind} />}
                placeholder={placeholder}
                onOpen={() => setIsDialogOpen(true)}
                onClear={() => onChange("")}
            />
            {isDialogOpen && (
                <AssetDialog
                    open={isDialogOpen}
                    onOpenChange={setIsDialogOpen}
                    kind={kind}
                    files={
                        kind === "video" ? assets.filter((asset) => asset.kind === "video" && isMediaAsset(asset)).map(takeLibraryAsset) : undefined
                    }
                    value={value}
                    onChange={(asset) => onChange(asset.id)}
                />
            )}
        </>
    );
}

/** What screen readers get from the image. An empty alt text is right for decorative images, so it's no warning. */
function altTextInfo(image: Asset | null) {
    if (image == null) {
        return undefined;
    }
    const alt = image.alt?.trim() ?? "";
    return (
        <>
            {alt !== "" ? `Alt text: “${alt}”` : "No alt text, which is right for decorative images"} ·{" "}
            <Link href={assetHref(image)}>Edit in Assets</Link>
        </>
    );
}

function captionsInfo(video: Asset | null, isDecorative: boolean) {
    if (video == null || isDecorative) {
        return undefined;
    }
    const hasCaptions = (video.captions ?? []).length > 0;
    return (
        <>
            {hasCaptions ? `Captions: ${video.captions?.join(", ")}` : "No captions, so people who can’t hear the video miss what is said"} ·{" "}
            <Link href={assetHref(video)}>Edit in Assets</Link>
        </>
    );
}

function VideoFileField({ id, fields, onChange, dragAsset, onDropMedia }: MediaBlockFieldsProps) {
    const key = mediaSourceKeys.damVideo;
    const video = findVideo(fields[key]);
    const { isDecorative } = videoOptions(fields, "damVideo");
    const isMissingCaptions = video != null && !isDecorative && (video.captions ?? []).length === 0;
    return (
        <AssetDropArea isPossible={dragAsset != null} onDrop={() => dragAsset != null && onDropMedia(dragAsset)}>
            <Field
                controlId={`${id}-video`}
                label="Video file"
                description={captionsInfo(video, isDecorative)}
                state={isMissingCaptions ? "warning" : "default"}
            >
                <AssetPicker kind="video" value={video} placeholder="No video" onChange={(videoId) => onChange({ ...fields, [key]: videoId })} />
            </Field>
        </AssetDropArea>
    );
}

function ImageField({ id, fields, onChange, dragAsset, onDropMedia }: MediaBlockFieldsProps) {
    const key = mediaSourceKeys.image;
    const image = findImage(fields[key]);
    return (
        <AssetDropArea isPossible={dragAsset != null} onDrop={() => dragAsset != null && onDropMedia(dragAsset)}>
            <Field controlId={`${id}-image`} label="Image" description={altTextInfo(image)}>
                <AssetPicker kind="image" value={image} placeholder="No image" onChange={(imageId) => onChange({ ...fields, [key]: imageId })} />
            </Field>
        </AssetDropArea>
    );
}

function EmbeddedVideoField({
    type,
    fields,
    showErrors,
    onChange,
}: Pick<MediaBlockFieldsProps, "fields" | "showErrors" | "onChange"> & { type: "youTubeVideo" | "vimeoVideo" }) {
    // A link being typed isn't wrong yet
    const [wasLeft, setWasLeft] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const key = mediaSourceKeys[type];
    const service = mediaTypeLabels[type];
    const value = fields[key];
    const suggestedType = suggestedVideoType(fields);
    const canShowError = showErrors || wasLeft;
    const error = canShowError && suggestedType == null ? validateMedia(fields)[key] : undefined;
    return (
        <div className={styles.embeddedVideo}>
            <Field
                label={`${service} link or video ID`}
                description={type === "youTubeVideo" ? "For example https://www.youtube.com/watch?v=…" : "For example https://vimeo.com/123456789"}
                state={error != null ? "error" : suggestedType != null ? "warning" : "default"}
                validationMessage={error ?? (suggestedType != null ? `This is a ${mediaTypeLabels[suggestedType]} video.` : undefined)}
            >
                <Input
                    ref={inputRef}
                    name={key}
                    inputMode="url"
                    autoComplete="off"
                    value={value}
                    onChange={(event) => onChange({ ...fields, [key]: event.target.value })}
                    onBlur={() => setWasLeft(true)}
                />
            </Field>
            {suggestedType != null && (
                <Button
                    variant="outlined"
                    color="secondary"
                    size="small"
                    onClick={() => {
                        onChange(moveToVideoType(fields, type, suggestedType));
                        // The button is gone then, the link is still in the same input
                        inputRef.current?.focus();
                    }}
                >
                    Use as {mediaTypeLabels[suggestedType]} video
                </Button>
            )}
        </div>
    );
}

/** How the video plays. Options that change along with another one say why. */
function VideoOptionFields({ type, fields, onChange }: Pick<MediaBlockFieldsProps, "fields" | "onChange"> & { type: VideoType }) {
    const [reasons, setReasons] = useState<Partial<Record<VideoOption, string>>>({});
    const titleId = useId();
    const options = videoOptions(fields, type);
    const hasPreviewImage = findImage(fields[previewImageKey(type)]) != null;
    const descriptions: Record<VideoOption, string | undefined> = {
        autoplay: hasPreviewImage
            ? "Has no effect with a preview image: the video starts with a click."
            : "The video starts by itself, without sound.",
        loop: "The video starts again when it ends.",
        showControls: "Play, pause, and volume.",
        isDecorative: options.showControls ? "Only without controls." : "Hides the video from screen readers.",
    };
    const labels: Record<VideoOption, string> = {
        autoplay: "Autoplay",
        loop: "Loop",
        showControls: "Show controls",
        isDecorative: "Decorative video",
    };
    const order: VideoOption[] = ["autoplay", "loop", "showControls", "isDecorative"];
    return (
        <div role="group" aria-labelledby={titleId} className={styles.videoOptions}>
            <strong id={titleId}>Playback</strong>
            {order.map((option) => (
                <Switch
                    key={option}
                    name={`${type}.${option}`}
                    checked={options[option]}
                    disabled={option === "isDecorative" && options.showControls}
                    description={
                        <>
                            {reasons[option] != null && <span className={styles.videoOptionReason}>{reasons[option]} </span>}
                            {descriptions[option]}
                        </>
                    }
                    onChange={(isOn) => {
                        const changed = changeVideoOption(fields, type, option, isOn);
                        setReasons(changed.reasons);
                        onChange(changed.fields);
                    }}
                >
                    {labels[option]}
                </Switch>
            ))}
            <span role="status" className={styles.visuallyHidden}>
                {order
                    .filter((option) => reasons[option] != null)
                    .map((option) => `${labels[option]}: ${reasons[option]}`)
                    .join(" ")}
            </span>
        </div>
    );
}

function PreviewImageField({
    type,
    fields,
    onChange,
    dragAsset,
}: Pick<MediaBlockFieldsProps, "fields" | "onChange" | "dragAsset"> & { type: VideoType }) {
    const key = previewImageKey(type);
    const change = (imageId: string) => onChange({ ...fields, [key]: imageId });
    return (
        <AssetDropArea isPossible={dragAsset?.kind === "image"} onDrop={() => dragAsset != null && change(takeLibraryAsset(dragAsset).id)}>
            <Field label="Preview image" description="Shown until someone starts the video with a click.">
                <AssetPicker kind="image" value={findImage(fields[key])} placeholder="No preview image" onChange={change} />
            </Field>
        </AssetDropArea>
    );
}

/**
 * The fields of a media block: an image, a video from the assets, or a video on YouTube or Vimeo. Each type keeps its fields while
 * another one is shown.
 */
export function MediaBlockFields(props: MediaBlockFieldsProps) {
    const { id, fields, onChange } = props;
    const type = activeMediaType(fields);
    return (
        <>
            <Field label="Type" layout="group">
                <SegmentedControl
                    aria-label="Type"
                    overflow="wrap"
                    className={styles.mediaTypes}
                    slotProps={{ group: { className: styles.mediaTypeOptions }, option: { className: styles.mediaTypeOption } }}
                    value={type}
                    onChange={(activeType) => onChange({ ...fields, activeType })}
                    options={mediaTypes.map((value) => ({ value, label: mediaTypeLabels[value], icon: <Icon name={typeIcons[value]} /> }))}
                />
            </Field>
            {type === "image" && <ImageField {...props} />}
            {type === "damVideo" && <VideoFileField {...props} />}
            {(type === "youTubeVideo" || type === "vimeoVideo") && <EmbeddedVideoField {...props} type={type} />}
            {type !== "image" && (
                <>
                    <VideoOptionFields key={type} {...props} type={type} />
                    <PreviewImageField {...props} type={type} />
                </>
            )}
            <Field label="Aspect ratio">
                <Select
                    name={`${id}-aspectRatio`}
                    value={fields.aspectRatio}
                    onChange={(aspectRatio) => aspectRatio != null && onChange({ ...fields, aspectRatio })}
                    options={aspectRatios.map(({ value, group }) => ({
                        value,
                        label: aspectRatioLabel(value),
                        group,
                        icon: (
                            <span className={styles.ratioIcon}>
                                <span data-orientation={group} style={{ "--ratio": cssAspectRatio(value) } as CSSProperties} />
                            </span>
                        ),
                    }))}
                />
            </Field>
        </>
    );
}
