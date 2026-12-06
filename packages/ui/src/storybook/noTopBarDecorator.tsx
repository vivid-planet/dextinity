import type { Decorator } from "@storybook/react-vite";

/**
 * Lets the sticky toolbar and header stick to the top of the window, since the stories have no top bar of an `AppShell` above them.
 */
export const noTopBarDecorator: Decorator = (Story) => (
    <div style={{ "--dextinity-table-root-sticky-offset": "0px" }}>
        <Story />
    </div>
);
