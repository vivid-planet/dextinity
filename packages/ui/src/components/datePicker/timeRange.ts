import { type TimeOfDay, toIsoTime } from "./dateValues";

/**
 * Where a time lies in a range: at the start or at the end.
 */
export type TimeRangePosition = "start" | "end";

/**
 * Whether a time at `position` keeps the range from ending before it starts, given the time at the other end, if any.
 */
export function isTimeInOrder(time: TimeOfDay, position: TimeRangePosition, otherTime: TimeOfDay | null): boolean {
    if (otherTime == null) {
        return true;
    }
    return position === "start" ? toIsoTime(time) <= toIsoTime(otherTime) : toIsoTime(time) >= toIsoTime(otherTime);
}
