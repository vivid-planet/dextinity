# Block Fixture Rules

Detailed rules for creating and maintaining block fixture services that generate realistic seed data for Dextinity blocks. Load this file when creating a new block, editing an existing block, or managing fixture services.

---

## Overview

Block fixtures are NestJS `@Injectable()` services that generate realistic seed data for development databases using `@faker-js/faker`. Each block fixture service maps 1:1 to an API block and implements a `generateBlockInput()` method that returns a populated block input shape.

---

## When to Create Fixtures

- Create a fixture service whenever a new block is created.
- Fixtures populate development databases with realistic test data so developers and editors can see how content looks without manually entering data.
- Each block fixture service corresponds to exactly one API block.

---

## File Structure and Naming

- **File:** `{block-name}-block-fixture.service.ts` (kebab-case)
- **Class:** `{BlockName}BlockFixtureService`
- **Location:** Discover the existing fixtures directory structure in the project. Fixtures typically live in `api/src/db/fixtures/generators/blocks/{category}/`.
- **Categories** typically mirror block types (e.g., `layout`, `media`, `navigation`, `teaser`, `text-and-content`). Place the new fixture in the category that best matches the block's purpose.

---

## Core Type and Interface

Projects define a shared `BlockFixture` type that every fixture service must satisfy:

```ts
import { type Block, type ExtractBlockInputFactoryProps } from "@dextinity/cms-api";

export type BlockFixture = {
    generateBlockInput: () => Promise<ExtractBlockInputFactoryProps<Block>>;
};
```

Every fixture service must implement `generateBlockInput()` returning `Promise<ExtractBlockInputFactoryProps<typeof TheBlock>>`. The service is decorated with `@Injectable()` and composes child fixture services via constructor injection.

---

## Fixture Patterns by Block Type

### 1. Composite Block Fixture

For blocks created with `createBlock()`. Inject child fixture services via the constructor, generate each field with faker, and delegate child blocks to their fixture services.

```ts
import { faker } from "@faker-js/faker";
import { Injectable } from "@nestjs/common";
import { DamImageBlock, type ExtractBlockInputFactoryProps } from "@dextinity/cms-api";
import { MyItemBlock, Variant } from "@src/documents/pages/blocks/my-item.block.js";
import { type BlockFixture } from "../block-fixture.type.js";
import { DamImageBlockFixtureService } from "../media/dam-image-block-fixture.service.js";
import { RichTextBlockFixtureService } from "../text-and-content/rich-text-block-fixture.service.js";

@Injectable()
export class MyItemBlockFixtureService implements BlockFixture {
    constructor(
        private readonly damImageBlockFixtureService: DamImageBlockFixtureService,
        private readonly richTextBlockFixtureService: RichTextBlockFixtureService,
    ) {}

    async generateBlockInput(): Promise<ExtractBlockInputFactoryProps<typeof MyItemBlock>> {
        return {
            title: faker.lorem.words({ min: 3, max: 9 }),
            variant: faker.helpers.arrayElement(Object.values(Variant)),
            image: await this.damImageBlockFixtureService.generateBlockInput(),
            description: await this.richTextBlockFixtureService.generateBlockInput(),
        };
    }
}
```

### 2. List Block Fixture

For blocks created with `createListBlock()`. Accept optional `min`/`max` parameters to control the number of generated items. Each item has a `key`, `visible` flag, and `props` delegated to the item fixture service.

```ts
import { faker } from "@faker-js/faker";
import { Injectable } from "@nestjs/common";
import { type ExtractBlockInputFactoryProps } from "@dextinity/cms-api";
import { MyListBlock } from "@src/documents/pages/blocks/my-list.block.js";
import { type BlockFixture } from "../block-fixture.type.js";
import { MyItemBlockFixtureService } from "./my-item-block-fixture.service.js";

@Injectable()
export class MyListBlockFixtureService implements BlockFixture {
    constructor(private readonly myItemBlockFixtureService: MyItemBlockFixtureService) {}

    async generateBlockInput(settings: { min?: number; max?: number } = {}): Promise<ExtractBlockInputFactoryProps<typeof MyListBlock>> {
        const { min = 2, max = 6 } = settings;
        const itemCount = faker.number.int({ min, max });

        const blocks = [];
        for (let i = 0; i < itemCount; i++) {
            blocks.push({
                key: faker.string.uuid(),
                visible: true,
                props: await this.myItemBlockFixtureService.generateBlockInput(),
            });
        }

        return { blocks };
    }
}
```

### 3. Blocks Block Fixture

For blocks created with `createBlocksBlock()`. Define a `Record<string, BlockFixture>` mapping each supported block type key to its fixture service. Iterate over all types and generate entries.

```ts
import { faker } from "@faker-js/faker";
import { Injectable } from "@nestjs/common";
import { type ExtractBlockInputFactoryProps } from "@dextinity/cms-api";
import { MyContentBlock } from "@src/documents/pages/blocks/my-content.block.js";
import { type BlockFixture } from "../block-fixture.type.js";
import { RichTextBlockFixtureService } from "../text-and-content/rich-text-block-fixture.service.js";
import { HeadingBlockFixtureService } from "../text-and-content/heading-block-fixture.service.js";
import { SpaceBlockFixtureService } from "../layout/space-block-fixture.service.js";

@Injectable()
export class MyContentBlockFixtureService implements BlockFixture {
    private readonly blockFixtures: Record<string, BlockFixture>;

    constructor(
        private readonly richTextBlockFixtureService: RichTextBlockFixtureService,
        private readonly headingBlockFixtureService: HeadingBlockFixtureService,
        private readonly spaceBlockFixtureService: SpaceBlockFixtureService,
    ) {
        this.blockFixtures = {
            richText: this.richTextBlockFixtureService,
            heading: this.headingBlockFixtureService,
            space: this.spaceBlockFixtureService,
        };
    }

    async generateBlockInput(): Promise<ExtractBlockInputFactoryProps<typeof MyContentBlock>> {
        const blocks = [];

        for (const [type, fixtureService] of Object.entries(this.blockFixtures)) {
            blocks.push({
                key: faker.string.uuid(),
                visible: true,
                type,
                props: await fixtureService.generateBlockInput(),
            });
        }

        return { blocks };
    }
}
```

### 4. One-Of / Union Block Fixture

For blocks created with `createOneOfBlock()` or `createLinkBlock()`. Generate all possible types in the `attachedBlocks` array and randomly select one as `activeType`.

```ts
import { faker } from "@faker-js/faker";
import { Injectable } from "@nestjs/common";
import { type ExtractBlockInputFactoryProps } from "@dextinity/cms-api";
import { MyOneOfBlock } from "@src/documents/pages/blocks/my-one-of.block.js";
import { type BlockFixture } from "../block-fixture.type.js";
import { DamImageBlockFixtureService } from "../media/dam-image-block-fixture.service.js";
import { DamVideoBlockFixtureService } from "../media/dam-video-block-fixture.service.js";

@Injectable()
export class MyOneOfBlockFixtureService implements BlockFixture {
    private readonly blockFixtures: Record<string, BlockFixture>;

    constructor(
        private readonly damImageBlockFixtureService: DamImageBlockFixtureService,
        private readonly damVideoBlockFixtureService: DamVideoBlockFixtureService,
    ) {
        this.blockFixtures = {
            image: this.damImageBlockFixtureService,
            damVideo: this.damVideoBlockFixtureService,
        };
    }

    async generateBlockInput(): Promise<ExtractBlockInputFactoryProps<typeof MyOneOfBlock>> {
        const attachedBlocks = [];

        for (const [type, fixtureService] of Object.entries(this.blockFixtures)) {
            attachedBlocks.push({
                type,
                props: await fixtureService.generateBlockInput(),
            });
        }

        const activeType = faker.helpers.arrayElement(Object.keys(this.blockFixtures));

        return { attachedBlocks, activeType };
    }
}
```

### 5. Simple / Empty Block Fixture

Blocks with no data fields return an empty object.

```ts
import { Injectable } from "@nestjs/common";
import { type ExtractBlockInputFactoryProps } from "@dextinity/cms-api";
import { MySpacerBlock } from "@src/documents/pages/blocks/my-spacer.block.js";
import { type BlockFixture } from "../block-fixture.type.js";

@Injectable()
export class MySpacerBlockFixtureService implements BlockFixture {
    async generateBlockInput(): Promise<ExtractBlockInputFactoryProps<typeof MySpacerBlock>> {
        return {};
    }
}
```

---

## Faker.js Guidelines for Realistic Values

Match the faker method to the field's semantic purpose. A headline should be a few words, not a paragraph. A link label should be 1–3 words. List item counts should be small.

| Field Semantic              | Faker Method                                        | Notes                                                           |
| --------------------------- | --------------------------------------------------- | --------------------------------------------------------------- |
| Title / headline            | `faker.lorem.words({ min: 3, max: 9 })`             | Short phrase, not a sentence                                    |
| Eyebrow / label             | `faker.lorem.words({ min: 2, max: 5 })`             | Compact label text                                              |
| Link text / button text     | `faker.lorem.words({ min: 1, max: 3 })`             | Very short                                                      |
| Sentence (fact, caption)    | `faker.lorem.sentence()`                            | Single sentence                                                 |
| Paragraph / body text       | `faker.lorem.paragraph()`                           | Inside the text blocks of a RichText                            |
| Anchor name                 | `faker.word.words(3)`                               | Short identifier                                                |
| Enum                        | `faker.helpers.arrayElement(Object.values(MyEnum))` | Import the enum from the block file                             |
| Boolean                     | `faker.datatype.boolean()`                          |                                                                 |
| Number (percentage/overlay) | `faker.number.int({ min: 50, max: 90 })`            | Constrain to a realistic range                                  |
| Number (list item count)    | `faker.number.int({ min: 2, max: 6 })`              | Small, realistic set                                            |
| Block key (UUID)            | `faker.string.uuid()`                               | Used for `key` in list/blocks entries                           |
| URL                         | `faker.internet.url()`                              | Or use `faker.helpers.arrayElement([...])` with predefined URLs |
| SEO title                   | `faker.word.words(2)`                               |                                                                 |
| SEO meta description        | `faker.word.words(20)`                              |                                                                 |

---

## RichText Fixture Pattern

Rich text blocks store TipTap JSON in `tipTapContent`: a `doc` node that contains the paragraphs, headings and lists.

> **Important:** The content must match the options of the block's `createTipTapRichTextBlock` call in the **API**. **Always check them** before writing fixture data. The names below (`"paragraph"`, `"heading-1"`) are the defaults. A project that sets `textBlocks` may use others.

### Paragraph Content

```ts
import { faker } from "@faker-js/faker";
import { Injectable } from "@nestjs/common";
import { type ExtractBlockInputFactoryProps } from "@dextinity/cms-api";
import { type RichTextBlock } from "@src/common/blocks/rich-text.block.js";
import { type BlockFixture } from "../block-fixture.type.js";

@Injectable()
export class RichTextBlockFixtureService implements BlockFixture {
    async generateBlockInput(): Promise<ExtractBlockInputFactoryProps<typeof RichTextBlock>> {
        return {
            tipTapContent: {
                type: "doc",
                content: Array.from({ length: faker.number.int({ min: 1, max: 3 }) }, () => ({
                    type: "textBlock",
                    attrs: { textBlock: "paragraph" },
                    content: [{ type: "text", text: faker.lorem.paragraph() }],
                })),
            },
        };
    }
}
```

For a block with `maxTextBlocks: 1`, generate exactly one text block.

### Heading Content

```ts
const generateHeadingRichText = () => ({
    tipTapContent: {
        type: "doc",
        content: [
            {
                type: "textBlock",
                attrs: { textBlock: faker.helpers.arrayElement(["heading-1", "heading-2", "heading-3"]) },
                content: [{ type: "text", text: faker.lorem.words({ min: 3, max: 9 }) }],
            },
        ],
    },
});
```

### Formatted Text, Links and Lists

Formats and links are `marks` of a text node. The `data` of a `link` mark is the input of the project's link block, so generate it with the link block's fixture service:

```ts
const paragraphWithLink = {
    type: "textBlock",
    attrs: { textBlock: "paragraph" },
    content: [
        { type: "text", text: "Read the " },
        {
            type: "text",
            text: "documentation",
            marks: [{ type: "bold" }, { type: "link", attrs: { data: await this.linkBlockFixtureService.generateBlockInput() } }],
        },
    ],
};

const list = {
    type: "bulletList", // or "orderedList"
    content: Array.from({ length: 3 }, () => ({
        type: "listItem",
        content: [{ type: "textBlock", attrs: { textBlock: "paragraph" }, content: [{ type: "text", text: faker.lorem.sentence() }] }],
    })),
};
```

### Notes

- `attrs.textBlock` must be the `name` of a text block the block allows. Inside a list item, only text blocks with the tag `p` are valid.
- `attrs.textBlockStyle` is optional and must be one of the `styles` of the text block, or of the list for a list item.
- `attrs.textAlign` is only valid if the block enables the alignment.
- Mark types are `bold`, `italic`, `underline`, `strike`, `superscript`, `subscript`, `link` and `inlineStyle` (with `attrs: { type: "…" }`). Use only the ones the block enables.
- An empty rich text still contains one text block: `{ type: "doc", content: [{ type: "textBlock", attrs: { textBlock: "paragraph" } }] }`. A `doc` without content and a text node with an empty `text` are invalid.
- Fixtures that call `transformToBlockData()` on the input don't validate it. Invalid content is saved and only fails when an editor saves the page.

---

## Registration and Parent Fixture Wiring

After creating a fixture service, perform these steps:

### 1. Register in the fixtures module

Add the new fixture service as a provider in the project's `fixtures.module.ts`:

```ts
// api/src/db/fixtures/fixtures.module.ts
import { MyItemBlockFixtureService } from "./generators/blocks/teaser/my-item-block-fixture.service.js";

@Module({
    providers: [
        // ... existing providers
        MyItemBlockFixtureService,
    ],
})
export class FixturesModule {}
```

### 2. Wire into the parent block's fixture

The new block is always registered in a parent block (typically a blocks-block like a page content block). Find the parent block's fixture service and add the new fixture there:

1. Inject the new fixture service into the parent fixture's constructor.
2. Add a new entry in the parent fixture's `blockFixtures` record, mapping the block's type key (the same camelCase key used in `supportedBlocks`) to the new fixture service.

```ts
// In the parent blocks-block fixture service
constructor(
    // ... existing injections
    private readonly myItemBlockFixtureService: MyItemBlockFixtureService,
) {
    this.blockFixtures = {
        // ... existing entries
        myItem: this.myItemBlockFixtureService,
    };
}
```

### 3. If the parent has no fixture

Check whether the parent blocks-block already has a fixture service. If it does not, ask the user whether a fixture service should be created for the parent block as well, or whether fixtures should be skipped entirely for this block.

### 4. Composite block parent

If the new block is a child of another composite block (not a blocks-block), inject the new fixture into that parent fixture's constructor and call its `generateBlockInput()` in the parent's own `generateBlockInput()` method.

---

## Editing Existing Block Fixtures

Whenever an existing block is modified, its fixture must be updated to match.

| Change Type             | Fixture Action                                                                                                                                                |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Field added**         | Add the new field to `generateBlockInput()` with an appropriate faker call.                                                                                   |
| **Field removed**       | Remove the field from `generateBlockInput()`.                                                                                                                 |
| **Field type changed**  | Update the faker call or child fixture delegation to match the new type.                                                                                      |
| **Enum values changed** | Update the enum import. No other fixture change is usually needed since `faker.helpers.arrayElement(Object.values(...))` picks from all values automatically. |
| **Block renamed**       | Rename the fixture service class, file, and all references (imports, constructor injections, module registration, parent fixture wiring).                     |

---

## Deleting a Block's Fixtures

When a block is deleted:

1. Delete the fixture service file.
2. Remove it from `fixtures.module.ts` providers.
3. Remove it from any parent fixture service (constructor injection, `blockFixtures` record entry, and import).
4. If the deleted block had child fixture services that are no longer used by any other fixture, delete those too.

---

## Conditional Logic Patterns

Some blocks have fields that depend on other field values. Reflect this in fixtures.

**Boolean-dependent fields:**

```ts
const autoplay = faker.datatype.boolean();

return {
    autoplay,
    showControls: !autoplay,
    // ...
};
```

**Enum-dependent optional fields:**

```ts
const variant = faker.helpers.arrayElement(Object.values(Variant));

return {
    variant,
    subtitle: variant === "expanded" ? faker.lorem.words({ min: 3, max: 9 }) : null,
    // ...
};
```

**Optional settings parameter for controlling generation behavior:**

```ts
async generateBlockInput(
    settings: { min?: number; max?: number; includeOptional?: boolean } = {},
): Promise<ExtractBlockInputFactoryProps<typeof MyBlock>> {
    const { min = 2, max = 6, includeOptional = true } = settings;
    // ...
}
```

---

## Cross-references

| Topic                                            | File                               |
| ------------------------------------------------ | ---------------------------------- |
| Block creation workflow and registration         | [SKILL.md](../SKILL.md)            |
| API block patterns, decorators, field rules      | [api-patterns.md](api-patterns.md) |
| Enum/select patterns and enum imports            | [select.md](select.md)             |
| RichText options (decide which content is valid) | [rich-text.md](rich-text.md)       |
| Image block types and selection                  | [image.md](image.md)               |
