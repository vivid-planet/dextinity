import { writeFileSync } from "fs";
import { mkdtemp, rm } from "fs/promises";
import { tmpdir } from "os";
import { join } from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { calculateFileHash, createFileUploadInputFromUrl, isValidSvg } from "./files.utils.js";

describe("Files Utils", () => {
    describe("createFileUploadInputFromUrl", () => {
        let directory: string;

        beforeAll(async () => {
            directory = await mkdtemp(join(tmpdir(), "files-utils-"));
        });

        afterAll(async () => {
            await rm(directory, { recursive: true, force: true });
        });

        it("detects the file type of an SVG file by its extension", async () => {
            const path = join(directory, "logo.svg");
            writeFileSync(path, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" /></svg>');

            const file = await createFileUploadInputFromUrl(path);

            expect(file.originalname).toBe("logo.svg");
            expect(file.mimetype).toBe("image/svg+xml");
        });

        it("detects the file type of a binary file by its content", async () => {
            const path = join(directory, "image.jpg");
            // PNG signature followed by an IHDR chunk, saved with a wrong extension
            writeFileSync(path, Buffer.from("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489", "hex"));

            const file = await createFileUploadInputFromUrl(path);

            expect(file.originalname).toBe("image.png");
            expect(file.mimetype).toBe("image/png");
        });

        it("throws if the file type can't be detected", async () => {
            const path = join(directory, "unknown");
            writeFileSync(path, "some text");

            await expect(createFileUploadInputFromUrl(path)).rejects.toThrow("Failed to detect the file type");
        });
    });

    describe("calculateFileHash", () => {
        let directory: string;

        beforeAll(async () => {
            directory = await mkdtemp(join(tmpdir(), "files-utils-"));
        });

        afterAll(async () => {
            await rm(directory, { recursive: true, force: true });
        });

        // Persisted as `contentHash` to deduplicate DAM files, so the encoding must not change.
        it("should return the hex-encoded md5 hash of the file contents", async () => {
            const filePath = join(directory, "hello.txt");
            writeFileSync(filePath, "Hello World");

            expect(await calculateFileHash(filePath)).toBe("b10a8db164e0754105b7a99be72e3fe5");
        });

        it("should hash files that are larger than a single chunk", async () => {
            const filePath = join(directory, "large.bin");
            writeFileSync(filePath, Buffer.alloc(1024 * 1024, 7));

            expect(await calculateFileHash(filePath)).toBe("24c8b42e9f4d53ef58987e469baaad49");
        });
    });

    describe("isValidSvg", () => {
        it("should return true if the svg doesn't contain any forbidden content", async () => {
            const cleanSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">
                <path fill="#242424" fill-rule="evenodd" d=""/>
            </svg>`;

            expect(await isValidSvg(cleanSvg)).toBe(true);
        });

        it("should return false if the svg contains a script tag", async () => {
            const svgWithScriptTag = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">
                <path fill="#242424" fill-rule="evenodd" d=""/>
                <script type="text/javascript">
                    alert("XSS");
                </script>
            </svg>`;

            expect(await isValidSvg(svgWithScriptTag)).toBe(false);
        });

        it("should return false if the svg contains an event handler", async () => {
            const svgWithOnloadHandler = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">
                <path onload="alert('XSS');" fill="#242424" fill-rule="evenodd" d=""/>
            </svg>`;

            expect(await isValidSvg(svgWithOnloadHandler)).toBe(false);
        });

        it("should return false if the svg contains a href attribute containing javascript", async () => {
            const svgWithOnloadHandler = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">
                <a href="javascript:alert(1)">
                <path onload="alert('XSS');" fill="#242424" fill-rule="evenodd" d=""/>
                </a>
            </svg>`;

            expect(await isValidSvg(svgWithOnloadHandler)).toBe(false);
        });

        it("should return false if the svg contains a script tag with a namespace prefix", async () => {
            const svgWithNamespacedScriptTag = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:x="http://www.w3.org/1999/xhtml" width="16" height="16" viewBox="0 0 16 16">
                <x:script>alert("XSS");</x:script>
            </svg>`;

            expect(await isValidSvg(svgWithNamespacedScriptTag)).toBe(false);
        });

        it("should return false if the svg contains an uppercase href attribute containing javascript", async () => {
            const svgWithUppercaseHref = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">
                <a XLINK:HREF="javascript:alert(1)">
                <path fill="#242424" fill-rule="evenodd" d=""/>
                </a>
            </svg>`;

            expect(await isValidSvg(svgWithUppercaseHref)).toBe(false);
        });

        it("should return true if the svg contains a role attribute", async () => {
            const svgWithRole = `<svg xmlns="http://www.w3.org/2000/svg" role="img" width="16" height="16" viewBox="0 0 16 16">
                <path role="presentation" fill="#242424" fill-rule="evenodd" d=""/>
            </svg>`;

            expect(await isValidSvg(svgWithRole)).toBe(true);
        });

        it("should return true if the svg contains a use element with a same-document fragment reference", async () => {
            const svgWithFragmentUse = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="16" height="16" viewBox="0 0 16 16">
                <defs><path id="icon" d=""/></defs>
                <use xlink:href="#icon" mask="url(#mask0)" transform="matrix(1,0,0,1,0,0)"/>
            </svg>`;

            expect(await isValidSvg(svgWithFragmentUse)).toBe(true);
        });

        it("should return false if the svg contains a use element referencing an external resource", async () => {
            const svgWithExternalUse = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">
                <use href="https://evil.example.com/payload.svg#icon"/>
            </svg>`;

            expect(await isValidSvg(svgWithExternalUse)).toBe(false);
        });
    });
});
