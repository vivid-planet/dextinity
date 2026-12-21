import { useSyncExternalStore } from "react";

import { Button } from "../../components/button/Button";
import { Field } from "../../components/field/Field";
import { Icon } from "../../components/icon/Icon";
import { Popover } from "../../components/popover/Popover";
import { SegmentedControl } from "../../components/segmentedControl/SegmentedControl";
import type { PrototypeOption } from "./prototypes";
import { usePopupOpen } from "./usePopupOpen";
import styles from "./WorkspaceToolbarControls.module.scss";

const valueSeparator = "\u0000";

/** The options' values in one snapshot, so that one hook follows all of them. */
function useOptionValues(options: PrototypeOption[]) {
    const snapshot = useSyncExternalStore(
        (onChange) => {
            const unsubscribes = options.map((option) => option.setting.subscribe(onChange));
            return () => unsubscribes.forEach((unsubscribe) => unsubscribe());
        },
        () => options.map((option) => option.setting.get()).join(valueSeparator),
    );
    return snapshot.split(valueSeparator);
}

/**
 * The prototype's own options, e.g. the user's role, to switch between the cases of its concept without showing the switches in its
 * design.
 */
export function OptionsMenu({ options }: { options: PrototypeOption[] }) {
    const [open, setOpen] = usePopupOpen();
    const values = useOptionValues(options);
    const changed = options.some((option, index) => values[index] !== option.setting.defaultValue);

    return (
        <Popover
            open={open}
            onOpenChange={setOpen}
            title="Options"
            placement="bottom-end"
            trigger={
                <Button
                    variant="text"
                    color="secondary"
                    size="small"
                    startIcon={<Icon name="gear" />}
                    aria-label={changed ? "Options · changed from the default" : "Options"}
                >
                    Options
                    {changed && <span className={styles.changedDot} aria-hidden />}
                </Button>
            }
        >
            <div className={`${styles.viewBody} ${styles.viewPanel}`}>
                {options.map((option, index) => (
                    <Field key={option.key} label={option.label} layout="group">
                        <SegmentedControl
                            size="small"
                            options={option.setting.options.map(({ value, title }) => ({ value, label: title }))}
                            value={values[index]}
                            onChange={(value) => option.setting.store(value)}
                        />
                    </Field>
                ))}
            </div>
            <div className={styles.viewFooter}>
                <Button
                    variant="text"
                    color="secondary"
                    size="small"
                    startIcon={<Icon name="reset" />}
                    disabled={!changed}
                    onClick={() => options.forEach((option) => option.setting.store(option.setting.defaultValue))}
                >
                    Reset to default
                </Button>
            </div>
        </Popover>
    );
}
