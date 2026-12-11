import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DamFileDownloadLinkBlock } from "./DamFileDownloadLinkBlock";

const file = {
    id: "1",
    name: "file.pdf",
    fileUrl: "https://example.com/file.pdf",
    size: 1,
    mimetype: "application/pdf",
    scope: null,
    altText: null,
    title: null,
};

describe("DamFileDownloadLinkBlock", () => {
    it("announces that the link opens in a new tab", () => {
        const html = renderToStaticMarkup(
            <DamFileDownloadLinkBlock data={{ file, openFileType: "NewTab" }}>
                <span className="text" />
            </DamFileDownloadLinkBlock>,
        );

        expect(html).toContain('target="_blank"');
        expect(html).toContain("> (opens in new window)</span></a>");
    });

    it("doesn't add the hint for downloads", () => {
        const html = renderToStaticMarkup(
            <DamFileDownloadLinkBlock data={{ file, openFileType: "Download" }}>
                <span className="text" />
            </DamFileDownloadLinkBlock>,
        );

        expect(html).toBe('<a href="https://example.com/file.pdf"><span class="text"></span></a>');
    });

    it("adds the hint inside the child with legacyBehavior", () => {
        const html = renderToStaticMarkup(
            <DamFileDownloadLinkBlock data={{ file, openFileType: "NewTab" }} newWindowHint="(öffnet in neuem Fenster)" legacyBehavior>
                <a>Link</a>
            </DamFileDownloadLinkBlock>,
        );

        expect(html).toMatch(/^<a href="[^"]+" target="_blank" rel="noopener">Link<span class="[^"]*"> \(öffnet in neuem Fenster\)<\/span><\/a>$/);
    });

    it("keeps dangerouslySetInnerHTML of the child with legacyBehavior", () => {
        const html = renderToStaticMarkup(
            <DamFileDownloadLinkBlock data={{ file, openFileType: "Download" }} legacyBehavior>
                <a dangerouslySetInnerHTML={{ __html: "<b>File</b>" }} />
            </DamFileDownloadLinkBlock>,
        );

        expect(html).toBe('<a href="https://example.com/file.pdf"><b>File</b></a>');
    });
});
