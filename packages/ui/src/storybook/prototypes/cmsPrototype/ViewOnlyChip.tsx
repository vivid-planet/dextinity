import { Chip } from "../../../components/chip/Chip";
import { Icon } from "../../../components/icon/Icon";

/** Takes the save state's place in an editor whose content the user may see but not change. */
export function ViewOnlyChip() {
    return (
        <Chip size="small" variant="outlined" color="secondary" startIcon={<Icon name="lock" />}>
            View only
        </Chip>
    );
}
