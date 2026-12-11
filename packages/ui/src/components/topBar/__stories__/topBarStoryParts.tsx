import { useState } from "react";

import { InfoMenu, type InfoMenuContact, type InfoMenuRelease } from "../../infoMenu/InfoMenu";
import { ScopeSwitcher, type ScopeSwitcherDimension } from "../../scopeSwitcher/ScopeSwitcher";
import { UserMenu } from "../../userMenu/UserMenu";

const scopeDimensions: ScopeSwitcherDimension[] = [
    {
        key: "country",
        label: "Country",
        options: [
            { value: "at", label: "Austria", shortLabel: "AT" },
            { value: "de", label: "Germany", shortLabel: "DE" },
            { value: "ch", label: "Switzerland", shortLabel: "CH" },
        ],
    },
    {
        key: "language",
        label: "Language",
        options: [
            { value: "de", label: "German", shortLabel: "de" },
            { value: "en", label: "English", shortLabel: "en" },
            { value: "fr", label: "French", shortLabel: "fr" },
        ],
    },
];

export function StoryScopeSwitcher({
    dimensions = scopeDimensions,
    initialValue = ["at", "de"],
}: {
    dimensions?: ScopeSwitcherDimension[];
    initialValue?: string[];
}) {
    const [value, setValue] = useState(initialValue);
    const [open, setOpen] = useState(false);
    return <ScopeSwitcher dimensions={dimensions} value={value} onChange={setValue} open={open} onOpenChange={setOpen} />;
}

export function StoryUserMenu({ name = "Max Mustermann", role = "Editor", onLogout }: { name?: string; role?: string; onLogout?: () => void }) {
    const [open, setOpen] = useState(false);
    return <UserMenu name={name} role={role} open={open} onOpenChange={setOpen} onLogout={onLogout} />;
}

export const infoMenuContacts: InfoMenuContact[] = [
    {
        label: "Your partner",
        name: "Pixelwerk GmbH",
        email: "support@pixelwerk.example",
        phone: "+43 732 123 456",
        hours: "Mon–Fri, 8 am – 5 pm",
    },
    {
        label: "Product support",
        name: "Dextinity",
        email: "support@dextinity.example",
        status: { label: "All systems operational", color: "success" },
    },
];

export const infoMenuDocumentationHref = "https://docs.dextinity.example";

export const infoMenuRelease: InfoMenuRelease = {
    version: "10.17.0",
    date: "24.11.2026",
    changes: [
        { type: "new", text: "Crop images directly in the image block." },
        { type: "new", text: "AI assistant suggests alt texts." },
        { type: "improved", text: "Page tree remembers expanded folders." },
        { type: "fix", text: "No false save conflict in the footer editor." },
    ],
    href: "https://docs.dextinity.example/release-notes",
};

export function StoryInfoMenu() {
    const [open, setOpen] = useState(false);
    return (
        <InfoMenu
            open={open}
            onOpenChange={setOpen}
            contacts={infoMenuContacts}
            documentationHref={infoMenuDocumentationHref}
            release={infoMenuRelease}
        />
    );
}
