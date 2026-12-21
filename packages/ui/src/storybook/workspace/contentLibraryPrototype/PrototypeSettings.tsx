import { SegmentedControl } from "../../../components/segmentedControl/SegmentedControl";
import { Typography } from "../../../components/typography/Typography";
import { useContentLibrary } from "./ContentLibraryContext";
import { type Role, roleLabels, type WritableScopesSetting } from "./contentLibraryData";
import styles from "./contentLibraryPrototype.module.scss";

/** Not part of the design: switches between the cases of the concept, e.g. the role or how many scopes the user may edit. */
export function PrototypeSettings() {
    const { settings, setSettings } = useContentLibrary();
    return (
        <div className={styles.prototypeSettings} aria-label="Prototype settings" role="group">
            <Typography variant="label">Prototype</Typography>
            <SegmentedControl<Role>
                aria-label="Role"
                size="small"
                value={settings.role}
                onChange={(role) => setSettings({ ...settings, role })}
                options={[
                    { value: "editor", label: roleLabels.editor },
                    { value: "libraryEditor", label: roleLabels.libraryEditor },
                ]}
            />
            <SegmentedControl<WritableScopesSetting>
                aria-label="Scopes the user can edit"
                size="small"
                value={settings.writableScopes}
                onChange={(writableScopes) => setSettings({ ...settings, writableScopes })}
                options={[
                    { value: "several", label: "3 scopes" },
                    { value: "one", label: "1 scope" },
                    { value: "none", label: "No scope" },
                ]}
            />
            <SegmentedControl<"success" | "error">
                aria-label="Result of copying"
                size="small"
                value={settings.failCopies ? "error" : "success"}
                onChange={(result) => setSettings({ ...settings, failCopies: result === "error" })}
                options={[
                    { value: "success", label: "Copy succeeds" },
                    { value: "error", label: "Copy fails" },
                ]}
            />
        </div>
    );
}
