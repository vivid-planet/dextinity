import type { Decorator } from "@storybook/react-vite";

import { AppShell } from "../components/appShell/AppShell";
import styles from "./appShellDecorator.module.scss";

/**
 * Wraps a story in an {@link AppShell} without navigation and top bar, for components that need the shell, such as the
 * `BulkActionBar`. Put it before `themeDecorator` in `decorators`, so the shell is inside the `Theme`.
 */
export const appShellDecorator: Decorator = (Story) => (
    <AppShell className={styles.appShell}>
        <Story />
    </AppShell>
);
