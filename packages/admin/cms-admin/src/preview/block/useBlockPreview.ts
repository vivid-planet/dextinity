import { useStoredState } from "@dextinity/admin";
import type { Dispatch, SetStateAction } from "react";

import { Device } from "../common/Device";

interface BlockPreviewApi {
    device: Device;
    setDevice: Dispatch<SetStateAction<Device>>;
    showOnlyVisible: boolean;
    setShowOnlyVisible: Dispatch<SetStateAction<boolean>>;
    minimized: boolean;
    setMinimized: Dispatch<SetStateAction<boolean>>;
}

const validDevices = [Device.Responsive, Device.Mobile, Device.Tablet, Device.Desktop];

function useBlockPreview(): BlockPreviewApi {
    const [storedDevice, setDevice] = useStoredState<Device>("previewDevice", Device.Responsive);
    // localStorage is shared by every app on the same origin, so the stored value might not be a valid Device
    const device = validDevices.includes(storedDevice) ? storedDevice : Device.Responsive;
    const [showOnlyVisible, setShowOnlyVisible] = useStoredState<boolean>("previewShowOnlyVisible", true);
    const [minimized, setMinimized] = useStoredState<boolean>("previewMinimized", false);

    return { device, setDevice, showOnlyVisible, setShowOnlyVisible, minimized, setMinimized };
}

export { type BlockPreviewApi, useBlockPreview };
