/** A layout on the 24 columns of the page's grid: space and columns in turns, starting and ending with space. */
export interface ColumnLayout {
    value: string;
    label: string;
    tracks: number[];
}

// The values have the names of the layouts in the CMS, so content and habits carry over
export const columnLayouts: ColumnLayout[] = [
    { value: "2-20-2", label: "Center large", tracks: [2, 20, 2] },
    { value: "4-16-4", label: "Center medium", tracks: [4, 16, 4] },
    { value: "6-12-6", label: "Center small", tracks: [6, 12, 6] },
    { value: "8-8-8", label: "Center extra small", tracks: [8, 8, 8] },
    { value: "9-9", label: "Same width", tracks: [2, 9, 2, 9, 2] },
    { value: "7-7", label: "Same width medium", tracks: [4, 7, 2, 7, 4] },
    { value: "12-6", label: "Weighted left", tracks: [2, 12, 2, 6, 2] },
    { value: "6-12", label: "Weighted right", tracks: [2, 6, 2, 12, 2] },
    { value: "11-8", label: "Asymmetric left", tracks: [0, 11, 2, 8, 3] },
    { value: "8-11", label: "Asymmetric right", tracks: [3, 8, 2, 11, 0] },
    { value: "8-10", label: "Asymmetric left small", tracks: [0, 8, 2, 10, 4] },
    { value: "10-8", label: "Asymmetric right small", tracks: [4, 10, 2, 8, 0] },
];

export const defaultColumnLayouts: Record<1 | 2, string> = { 1: "2-20-2", 2: "9-9" };

export function columnLayout(value: string) {
    return columnLayouts.find((layout) => layout.value === value) ?? columnLayouts[4];
}

export function columnCount(value: string): 1 | 2 {
    return columnLayout(value).tracks.length === 3 ? 1 : 2;
}

export function columnTemplate(value: string) {
    return columnLayout(value)
        .tracks.map((track) => `minmax(0, ${track}fr)`)
        .join(" ");
}
