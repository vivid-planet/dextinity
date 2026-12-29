import { type PropsWithChildren, type ReactNode, useState } from "react";

import { DevicePreview, type DevicePreviewDevice } from "../../../components/devicePreview/DevicePreview";
import styles from "./cmsPrototype.module.scss";

interface SampleSiteProps {
    url: string;
    image?: string;
    hideStage?: boolean;
    /** The previewed device, for an editor whose fields depend on it. Without it, the preview keeps the device itself. */
    device?: DevicePreviewDevice;
    onDeviceChange?: (device: DevicePreviewDevice) => void;
    /** Actions at the start of the preview's toolbar. */
    startActions?: ReactNode;
    /** Further actions at the end of the preview's toolbar. */
    actions?: ReactNode;
}

/**
 * The website the CMS edits, in the preview of an editor.
 */
export function SampleSite({
    url,
    image,
    hideStage,
    device: deviceProp,
    onDeviceChange,
    startActions,
    actions,
    children,
}: PropsWithChildren<SampleSiteProps>) {
    const [ownDevice, setOwnDevice] = useState<DevicePreviewDevice>("responsive");
    const device = deviceProp ?? ownDevice;
    return (
        <DevicePreview
            url={url}
            device={device}
            onDeviceChange={(next) => {
                setOwnDevice(next);
                onDeviceChange?.(next);
            }}
            startActions={startActions}
            actions={actions}
        >
            <div className={styles.site}>
                <header className={styles.siteHeader}>
                    <span className={styles.siteLogo}>Example Inc.</span>
                    <nav className={styles.siteNav}>
                        <span>Products</span>
                        <span>Services</span>
                        <span>About us</span>
                        <span>News</span>
                    </nav>
                </header>
                {!hideStage && (image != null ? <img className={styles.siteStage} src={image} alt="" /> : <div className={styles.siteStage} />)}
                <main className={styles.siteMain}>{children}</main>
                <footer className={styles.siteFooter}>
                    <span>© Example Inc.</span>
                    <span>Imprint · Privacy</span>
                </footer>
            </div>
        </DevicePreview>
    );
}
