import type { CSSProperties } from "react";

import { Icon } from "../../../components/icon/Icon";
import { findImage, findVideo } from "./blockAssets";
import { focalPosition } from "./cmsData";
import styles from "./cmsPrototype.module.scss";
import {
    activeMediaType,
    cssAspectRatio,
    embeddedVideoId,
    mediaSourceKeys,
    mediaThumbnail,
    mediaTypeLabels,
    previewImageKey,
    videoOptions,
    type VideoType,
} from "./mediaBlock";
import { MediaPlaceholder } from "./PreviewPlaceholders";

function VideoPreview({ fields, type }: { fields: Record<string, string>; type: VideoType }) {
    const { autoplay, showControls } = videoOptions(fields, type);
    const thumbnail = mediaThumbnail(fields);
    const hasPreviewImage = findImage(fields[previewImageKey(type)]) != null;
    const video = type === "damVideo" ? findVideo(fields[mediaSourceKeys.damVideo]) : null;
    const id = type !== "damVideo" ? embeddedVideoId(fields, type) : null;
    if (video == null && id == null) {
        return <MediaPlaceholder kind="video" />;
    }
    // With a preview image, the website waits for a click before it loads the player
    const isWaiting = hasPreviewImage || !autoplay;
    return (
        <div className={styles.previewVideo}>
            {thumbnail != null && <img src={thumbnail} alt="" />}
            {id != null && !hasPreviewImage && (
                <span className={styles.previewVideoTitle}>
                    {mediaTypeLabels[type]} video {id}
                </span>
            )}
            {isWaiting && (
                <span className={styles.previewVideoPlay}>
                    <Icon name="play" />
                </span>
            )}
            {!showControls && !hasPreviewImage && (
                <span className={styles.previewVideoPause}>
                    <Icon name="pause" />
                </span>
            )}
            {showControls && !hasPreviewImage && (
                <span className={styles.previewVideoControls}>
                    <Icon name={isWaiting ? "play" : "pause"} />
                    <span className={styles.previewVideoTimeline} />
                    {video?.duration != null && <span>{video.duration}</span>}
                    <Icon name={autoplay ? "volume-mute" : "volume-full"} />
                </span>
            )}
        </div>
    );
}

/**
 * A media block as the website shows it. Videos don't play here, as in the preview of the CMS; the play button and the controls show how
 * the video starts.
 */
export function MediaBlockPreview({
    fields,
    isBackground = false,
    aspectRatio = fields.aspectRatio,
}: {
    fields: Record<string, string>;
    /** Fills the area around it. */
    isBackground?: boolean;
    /** The aspect ratio the block around it gives, in place of its own. */
    aspectRatio?: string;
}) {
    const type = activeMediaType(fields);
    const image = findImage(fields[mediaSourceKeys.image]);
    return (
        <div
            className={styles.previewMedia}
            data-fill={isBackground ? "" : undefined}
            style={{ "--ratio": cssAspectRatio(aspectRatio) } as CSSProperties}
        >
            {type !== "image" && <VideoPreview fields={fields} type={type} />}
            {type === "image" &&
                (image != null ? (
                    <img src={image.src} alt={image.alt ?? ""} style={{ objectPosition: focalPosition(image) }} />
                ) : (
                    <MediaPlaceholder kind="image" />
                ))}
        </div>
    );
}
