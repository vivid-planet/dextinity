import { Icon } from "../../../../components/icon/Icon";
import { SegmentedControl } from "../../../../components/segmentedControl/SegmentedControl";
import { type SettingReach, settingReach } from "../../../pageTypes/userSettings";

const reachOptions = [
    { value: "everywhere" as const, label: "All devices", icon: <Icon name="devices" /> },
    { value: "device" as const, label: "This device", icon: <Icon name="device-desktop" /> },
];

/** Whether a group of settings follows the user to every device or stays on this one, e.g. the density of a small laptop. */
export function SettingReachControl({ setting, label }: { setting: keyof typeof settingReach; label: string }) {
    const reach = settingReach[setting].useValue();
    return (
        <SegmentedControl<SettingReach>
            aria-label={`Where the ${label} applies`}
            size="small"
            options={reachOptions}
            value={reach}
            onChange={(value) => settingReach[setting].store(value)}
        />
    );
}
