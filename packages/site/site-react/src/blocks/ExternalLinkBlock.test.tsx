import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ExternalLinkBlock } from "./ExternalLinkBlock";

const data = { targetUrl: "https://example.com", openInNewWindow: false, noFollow: false };

describe("ExternalLinkBlock", () => {
    it("announces that the link opens in a new window", () => {
        const html = renderToStaticMarkup(
            <ExternalLinkBlock data={{ ...data, openInNewWindow: true }}>
                <span className="text" />
            </ExternalLinkBlock>,
        );

        expect(html).toContain('target="_blank"');
        expect(html).toContain('<span class="text"></span><span');
        expect(html).toContain("> (opens in new window)</span></a>");
    });

    it("doesn't add the hint when the link opens in the same window", () => {
        const html = renderToStaticMarkup(
            <ExternalLinkBlock data={data}>
                <span className="text" />
            </ExternalLinkBlock>,
        );

        expect(html).toBe('<a href="https://example.com"><span class="text"></span></a>');
    });

    it("uses the given hint", () => {
        const html = renderToStaticMarkup(
            <ExternalLinkBlock data={{ ...data, openInNewWindow: true }} newWindowHint="(öffnet in neuem Fenster)">
                <span className="text" />
            </ExternalLinkBlock>,
        );

        expect(html).toContain("> (öffnet in neuem Fenster)</span></a>");
    });

    it("adds the hint inside the child with legacyBehavior", () => {
        const html = renderToStaticMarkup(
            <ExternalLinkBlock data={{ ...data, openInNewWindow: true }} legacyBehavior>
                <a className="link">Link</a>
            </ExternalLinkBlock>,
        );

        expect(html).toMatch(
            /^<a class="link" href="https:\/\/example.com" target="_blank">Link<span class="[^"]*"> \(opens in new window\)<\/span><\/a>$/,
        );
    });
});
