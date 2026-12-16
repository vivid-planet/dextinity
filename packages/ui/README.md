# @dextinity/ui

An **experimental** React component library. Its main entry contains only UI, and it is not specific to the admin: any React application can use it.

It builds on an unstyled foundation rather than evolving the MUI-based components of `@dextinity/admin`; `@base-ui/react` is the chosen foundation.

## Documentation

- **This README** is for developers who work on `@dextinity/ui` itself.
- **[`AGENTS.md`](AGENTS.md)** adds only what AI agents need and people don't.
- **The [Storybook](https://next--6adb09e1f667e1e0e9a4a772.chromatic.com)** is for developers who use the package: its docs pages, and the component docs built from TSDoc and stories.

When this README needs something that the Storybook already explains, it links to the explanation instead of repeating it. A change to a convention updates this README in the same change. How applications install the package and import its styles and icons is in the Storybook's Intro page.

## Experimental

Changesets and migration guide entries are not created for changes within this package.

## Non-goals

- **Logic in the main entry.** Logic that is not UI goes into its own entry point, which the main entry never imports. Its libraries are optional peer dependencies.
- **No dependency on `@mui/material`, `@mui/system`, Emotion, or any other part of the existing `@dextinity/admin` styling stack.** This package is a fresh foundation; cross-imports reintroduce the competing system it removes.

## Folder and file names

- **Feature folders** use camelCase (`button/`, `iconButton/`).
- **Component file**: `<ComponentName>.tsx` (PascalCase), one per component feature.
- **Non-component code file**: `<featureName>.ts(x)` (camelCase) for utilities and hooks.
- **Styles**: `<ComponentName>.module.scss` (CSS Modules with SCSS).
- **Tokens**: `<ComponentName>.tokens.scss`, a `tokens` mixin with the component's CSS custom properties (see [Component tokens](#component-tokens)).
- **Unit tests**: `__tests__/<ComponentName>.test.tsx` or `__tests__/<featureName>.test.ts`, in a `__tests__/` folder next to the code they test (see [Testing](#testing)).

## Component conventions

The Storybook's [Components](https://next--6adb09e1f667e1e0e9a4a772.chromatic.com/?path=/docs/foundations-components--docs) page tells consumers what these conventions mean for them. A change to a convention that consumers see also updates that page.

### Exports

- Props are exported as an interface named `<ComponentName>Props`, never a type alias. Only when variants take different props is `<ComponentName>Props` a union of exported interfaces, one per group of variants with the same props.
- The resolved configuration is exported as a type named `<ComponentName>OwnerState`.
- The component is exported as `<ComponentName>`, wrapped in `forwardRef`.

### TSDoc

Components and utilities are documented in TSDoc on the export itself, so the docs ship with the package, get picked up by Storybook, and stay next to the code.

Keep each comment as close as possible to what it describes: the component comment says what the component is for, while a prop's description and its `@defaultValue` go on the prop. Describe what a component is for in general, not only the place where it is used today, and mention that place at most as an example: "Shows a short status, such as the state of an order", not "Shows the state of an order". Only when the name itself names the place, such as `OrderStatus`, describe the component for that place. Say what a feature does, not how (leave out the rendered element, prop forwarding, the base-ui foundation) and not why (the commit carries that); don't merely restate the name. Keep it as short as the feature allows. Don't link to Storybook pages. The shared override-API members — `className`, `slots`, `slotProps`, and the `OwnerState` type — share the wording shown below, extended only where a component needs more detail.

```tsx
/**
 * Buttons allow users to take actions, and make choices, with a single tap.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(props, ref) {
    // ...
});

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type ButtonOwnerState = {
    variant: "contained" | "outlined" | "text";
    disabled: boolean;
};

export interface ButtonProps {
    /**
     * Visual emphasis: `contained` for the main action, `outlined` and `text` for less important ones.
     *
     * @defaultValue `"contained"`
     */
    variant?: "contained" | "outlined" | "text";
    /** The label: a verb for the action, e.g. "Save". */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: ButtonSlots;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: ButtonSlotProps;
}
```

An exported component that takes `children` declares the prop in its props interface with TSDoc, as `Button` does above, so the props table shows its description. The interface omits `children` from the props it extends and doesn't use `PropsWithChildren`, and the component comment doesn't describe `children`. The prop is required when the component shows nothing useful without it.

The docs page of a component lists its slots: the TSDoc of a member of `<ComponentName>SlotProps` is the slot's description, and the `@defaultValue` of a member of `<ComponentName>Slots` is the slot's element. A slot without a `@defaultValue` shows the component or Base UI part that the type of its `slotProps` is for.

A change that makes a comment inaccurate updates it in the same change.

### Controlled values

Components are pure UI and always controlled: a value comes with its change handler (`value` + `onChange`, `checked` + `onChange`, `open` + `onOpenChange`), and there is no `defaultValue`. A value prop is required when the component always has that value (`Checkbox`'s `checked`), and optional when the component also works without it (`ToolbarButton`'s `selected`).

### Prop names

- **Ids** — a prop that holds one id ends in `Id`, one that holds a list of ids ends in `Ids`: `currentId`, `expandedIds`.
- **The current item** — the item of the current page or place is `current`, as in `aria-current`: `MainNavigationItem`'s `current`, `SideNav`'s `currentId`. Don't call it `active`.
- **Colors** — a prop that picks a color is `color`, not `tone`.
- **Values** — a value with the same meaning has the same name in every component. For example, the status colors use the words of `Field`'s `state`: `success`, `warning`, `error`.
- **Sizes** — `size` takes `small`, `default`, and `large`, and `xlarge` when a component needs a larger one. The default is `default`. Don't use abbreviations such as `md` or `lg`.
- **Disabled values** — an option object disables itself with a `disabled` field: `{ value, label, disabled }`. Where the values aren't such option objects, a callback named `is<Thing>Disabled` disables them: `Combobox`'s `isOptionDisabled`, the date pickers' `isDateDisabled`, `DateTimePicker`'s `isTimeDisabled`.

### Form controls and `Field`

Form controls are pure controls, like `Input`: `Select`, `DatePicker`, `Textarea`, `RadioGroup`, and the others have no `label`, `required`, `description`, `validationMessage`, or `state` props. `Field` holds all of that and the control follows it through `useFieldContext()`: the field's id, `aria-labelledby`, `aria-describedby`, `required`, `disabled`, `readOnly`, and invalid state. Usage: `<Field label="Location" required description="…" validationMessage="…"><Select … /></Field>`.

`Input` is the exception that still has `state` and `required`, for an input on its own with native form validation; inside a `Field`, the field's state and `required` apply.

Controls take no other HTML attributes than their name, description, `id`, `className`, and `style`: put `onFocus`, `onBlur`, and `data-*` attributes on the `Field`, whose root receives the focus events that bubble up from the control. For a control on its own, wrap it in a `Field` without `label`. In development, a control warns when the surrounding field's `layout` doesn't fit it.

- **Box controls** (e.g. `Select`, `DatePicker`, `NumberInput`, `Textarea`, `RichTextEditor`) render through the internal `ControlFrame`: inside a `Field` they take the field's box; on their own they draw a box without a label and take their name from `aria-label` or `aria-labelledby`. A control that finds an error itself, such as a date picker with typed text that is no date, reports it with `setControlReport`, and the field shows it as its validation message, announces it politely, and sets its `state` to `error`; a `validationMessage` of the app is not announced. `ControlFrame` also sets the error as the custom validity of the input that holds it, so the surrounding form can't be submitted while the error shows. `RichTextEditor` needs `<Field layout="stacked">`.
- **Group controls** (e.g. `RadioGroup`, `CheckboxGroup`, `SegmentedControl`, `Slider`, `FileUpload`, `FocalPointPicker`) draw their own frame and go in `<Field layout="group">`, which draws no box and renders the label as the name of the control's group element (`useGroupControl`). On their own, `aria-label` names the group. They follow the field's `readOnly`: the value stays visible and focusable, and changes are ignored. `role="group"` and `role="slider"` can't take `aria-required`, so in a required field, `CheckboxGroup`, `FileUpload`, `FocalPointPicker`, and `Slider` read the field's hidden `labels.required` ("Required") as part of their description instead.
- **A single `Checkbox` or `Switch`** keeps its text as its name, so its `Field` takes no `label`: a label would name nothing. For a validation message, it goes in a `<Field layout="group">` without `label`.
- **`description` vs. `info`.** `description` is what everyone needs to fill in a field, e.g. the expected format; it is visible below the field until a validation message takes its place in the `success`, `warning`, or `error` state. `info` (on `Field` and `FieldLabel`) is background most users don't need; it sits behind a focusable info button right after the `<label>` element, shows in a tooltip on hover, focus, and tap, and describes the control through `aria-describedby`. The button's name comes from `labels.infoButton` ("More information"), its icon from `slots.infoIcon` and `slotProps.infoIcon`.

### Text

Component source contains no literal text (`react/jsx-no-literals`): every visible or accessible string comes from props, so the consuming application translates it.
Where a component needs built-in strings (e.g. "Close"), it takes a `labels` prop with English defaults.
A label that contains a value is a function of it, e.g. `page: (page: number) => string`.

`LabelsProvider` sets the labels of all components in its subtree, by component name, so an application translates them once.
A component reads them with `useLabels("<ComponentName>", defaultLabels, labelsProp)`: its own `labels` prop wins over the provider's labels, and these over the English defaults.
A component that takes `labels` exports its `<ComponentName>Labels` interface and is listed in `ComponentLabels`.

### Root and primary element props

A component's primary element is the native element that does its job — the `<button>` of a button, the `<input>` of a text field, the `<img>` of an image. A component extends the props of its primary element and passes the ones it doesn't handle itself to that element, so a consumer can set any attribute or event handler it accepts without us maintaining a dedicated prop for each. By default it doesn't re-declare or document them; they stay as the element defines them. It re-declares one with TSDoc when the component depends on it: the `aria-label` that names a component without visible text, the `onClick` of an action, `href`, `render`, `placeholder`, or a `style` for a documented custom property. A story never describes a prop through `argTypes.description`.

Usually the primary element is the root. When a component wraps it, for example to place adornments next to it, `className` and `style` go to the root, where they place and size the component, and `slotProps.root` sets the root's other props. The primary element is then a slot, so `slotProps` also reaches it like any other part.

### Override props

The exported components share one set of override props; each offers the ones that apply to it. The [styling contract](#styling-contract) is the primary way to style a component; these props do what it can't — place and swap inner parts, and set or vary their props.

- **`className`** — a string, merged with the contract classes, never replacing them. It is not a function: every value in `ownerState` already emits a `data-*` attribute, so an `ownerState`-dependent class would add nothing.
- **`slots`** — sets which element a named inner part renders as. Every inner part is a slot, so a consumer can reach it through `slots` and `slotProps`. A slot is named after its job, not after what it shows by default (`clearIcon`, not `crossIcon`). A part that appears in only one state also names that state (`errorIcon`). The root is not a slot — it is the component's own outermost element, configured through the component's top-level props (`className`, `style`, and, when the root is the primary element, event handlers, ARIA, …), and through `slotProps.root` when the component wraps its primary element.
- **`slotProps`** — props for those same inner parts, as an object **or** a function of `ownerState`. Their type follows the element chosen for the slot in `slots`, and falls back to the slot's default element when `slots` is omitted. They are merged with the component's own props, so a contract class or handler is never dropped.
- **`ownerState`** — one object per component: the resolved configuration (`variant`, `disabled`, …) that influences the component's appearance or behavior; the root's `data-*` attributes are derived from it. It holds no transient interaction state (hover/press/focus).

A slot accepts any element only while the component injects nothing element-specific into it — a universal prop like `className` is fine, `href` is not. When the component injects an element-specific prop, the slot narrows to the elements that accept it — a minimum prop contract any intrinsic element or custom component can satisfy. A part limited for semantic reasons instead — a heading restricted to `h1`–`h6` — takes a fixed set of allowed elements.

### Styling contract

Every component emits a stable, predictable contract for consumer styling: a consumer writes plain CSS against it, with no React API involvement required. It is part of the public API — renaming an emitted class or `data-*` attribute is a breaking change.

The contract has two parts: **structural class names** for a component's elements, and **owner-state styling** for the resolved configuration, expressed as `data-*` attributes.

**Structural class names** identify a component's root and its parts:

- **Root** — `dextinity<Component>`. The outermost element of a component, camelCased. Examples: `dextinityButton`, `dextinityField`.
- **Parts** — `dextinity<Component>__<partName>`. A part is a named sub-element; the part name is camelCased. Examples: `dextinityButton__startIcon`, `dextinityField__label`.

**Owner-state styling** uses `data-*` attributes on the root element, following base-ui's own conversion of an owner-state object:

- **Enum state** → a single valued attribute: `data-variant="contained"`.
- **Boolean state** → presence only: `data-disabled` (absent when false).
- The attribute name is `data-` + the owner-state key in lowercase: `readOnly` becomes `data-readonly`.

**Emission.** These attributes cover owner-state values only; parts are class names. How a component emits them depends on its foundation: one rendered through `useRender` passes `state: ownerState` for base-ui to convert; one built on a base-ui primitive lets the primitive emit the state it owns and passes the rest inline (`data-variant={variant}`).

**Composition.** When a component of this package is used as the root of another component, both root classes appear on the same element — a `CustomButton` rendering through `Button` produces `dextinityButton dextinityCustomButton`. Either layer is targetable.

**Authoring source.** The SCSS module's local class names match the public part names; the stylesheet's file name is the single source of a component's emitted name. The mapping:

| Source local | Emitted DOM class            |
| ------------ | ---------------------------- |
| `root`       | `dextinityButton`            |
| `startIcon`  | `dextinityButton__startIcon` |

- A component with no single dominant element names no class `root`.
- Owner-state styles use attribute selectors nested under `.root` with `&` (`.root { &[data-variant="contained"] { … } }`).

### Server rendering

A component renders the same on the server and the client.
While it renders, it reads no `window`, `localStorage`, `matchMedia`, or other browser state; it reads them only in an effect or through `useSyncExternalStore` with a server snapshot.
A component may read React context, e.g. the labels of `LabelsProvider`.
When the application gives the provider the same value on the server and the client, the context doesn't change the hydration.
Components are not React Server Components, because they use state, effects, and context.
In an application with React Server Components, render `LabelsProvider` and define its labels in a client component: labels with values are functions, which a Server Component can't pass to a client component.

### Stories

The Storybook sidebar mirrors the design system's areas — Foundations, Building blocks, Shell, Patterns, Page types — and each area's pages: a story title is `<Area>/<Page>/<Component>`, e.g. `Building blocks/Buttons/IconButton`. Each consumer-facing component has its own story file in an `__stories__/` directory next to its source; story-only helpers such as decorators live in [`src/storybook/`](src/storybook). The component's TSDoc and prop table (see [TSDoc](#tsdoc)) drive its autodocs page, so stories don't restate it. The page ends with a table of the tokens that `meta.component` reads, with their live values (see [Component tokens](#component-tokens)); a page without `meta.component` has no table.

The docs show only the body of a story's `render` function, or `meta.component` when it has none, so everything the example needs goes inside it. A `render` function names its parameter `args`.

The docs don't show decorators, so a decorator only sets the stage, such as the theme or a background. A parent that the component needs, such as the `Toolbar` of a `ToolbarButton`, goes into `render`.

On the docs page, each story is only as tall as its content, and its frame cuts off what overflows it. So that a popup, such as a select's options, a menu, a calendar, or a dialog, isn't cut off or shrunk, the story grows when the popup opens: it measures the open popup and makes room for it, and keeps that room once the popup closes. When the popup still lacks room because its trigger is next to the window's edge, e.g. a select at the window's bottom, the page scrolls so that the popup opens in full. No story sets a height for this. A story whose popup opens above its trigger, e.g. a menu in a bar at the bottom of the page, sets `parameters.popupRoom` to `{ side: "above" }`, so the room is made above the story and the popup doesn't flip below. `test:storybook` checks that the frame doesn't cut off or shrink a popup (see [Testing](#testing)).

A modal overlay that starts open, such as a dialog or a drawer, would lock the docs page's scrolling and take the reader's focus, so on the docs page such a story shows only its trigger, closed; its own page still starts open. Set `parameters.closedOnDocsPage` to `true`, on the meta or the story, and the docs page sets its `open` arg to `false`, which its own page sets back; a story without an `open` arg reads `viewMode` from its `render` function's context instead. When the reader opens a modal overlay from the docs page, it shows inside the story, which grows to fit it.

A story that needs styles, for example to show a customization, puts them in a `.module.scss` file next to the story file and uses it in its `render` function. The file contains only styles that belong to the example: the docs show it next to the story's code.

```tsx
import sizeStyles from "./iconSize.module.scss";

export const CustomSize: Story = {
    render: (args) => <Icon {...args} className={sizeStyles.largeIcon} />,
};
```

#### Controlled stories

The Controls panel drives every story of a controlled component, and a change on the canvas shows in the Controls panel. `useControlledArg(args, "<prop>", context)` from [`src/storybook/storyArgs.ts`](src/storybook/storyArgs.ts) binds the prop to its arg in both directions; call it in the `render` function, with the arguments `render` receives, instead of `useState`, and keep calling the arg's `fn()` callback, so the Actions panel still logs the change. Storybook's `useArgs` throws in a `render` function that also uses React's hooks. The docs show `useState(args.<prop>)` in its place, so the shown code works when copied.

```tsx
render: (args, context) => {
    const [checked, setChecked] = useControlledArg(args, "checked", context);
    return (
        <Checkbox
            {...args}
            checked={checked}
            onChange={(next) => {
                args.onChange(next);
                setChecked(next);
            }}
        />
    );
},
```

A story that shows several instances side by side, each with its own state, renders a `Stateful<Component>` wrapper with `useState` and hides the controlled prop's control with `argTypes: { <prop>: { control: false } }`. A story that composes the component into a larger example that ignores its args turns the Controls panel off with `parameters: { controls: { disable: true } }`. Either way, no control is left that does nothing.

A play function checks both directions: `updateStoryArgs(id, { <prop>: … })` changes an arg the way the Controls panel does, and `recordArgsUpdates({ id, abortSignal })` collects the args a change on the canvas writes back. The story tests apply arg changes through `argsUpdatesInTestsDecorator`, as no Storybook UI does there. Because Storybook's own mock reset would also run on the re-render after such a change and clear the calls a play function checks, the preview turns it off (`parameters.test.restoreMocks: false`) and `restoreMocksOnFirstRender` restores the mocks before a story's first render instead.

`meta.component` is always the real component, never a story wrapper, so the props table lists its props and their descriptions; a wrapper the stories need is rendered from `meta.render`. The preview hides the `ref` row of every props table, since `ref` reaches the table only for some components and without a description.

#### Main story

`__stories__/<ComponentName>.stories.tsx`, included in autodocs, is the component's consumer-facing documentation: a new variant, feature, or state gets a story in the same change, keeping the docs page current.

Stories use [Component Story Format 3](https://storybook.js.org/docs/api/csf), typed with `satisfies` so `meta` is checked against the component's props and each story inherits its args:

```tsx
const meta = {
    component: Button,
    args: { children: "Button", onClick: fn() },
    argTypes: { children: { control: "text" } },
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;
```

`meta.args` holds only what a practical example needs: required content such as `children`, and the event handlers that make it interactive. It omits any prop that has a component default — a defaulted prop is set in the story that demonstrates it instead.

The first story is `Default`, the autodocs example: it sets no args of its own, showing that smallest practical example. Each prop that changes the component visibly then gets one story per option; a prop that changes only semantics, such as `Typography`'s `element`, stays a control, since a story per value would look the same.

Each declared prop is exposed as a control through `argTypes`, by kind:

- **Boolean** — a toggle.
- **Enum** — `radio` for three options or fewer, `select` for more.
- **Text** — a `ReactNode` prop that holds text, such as a label, a title, a description, or the text `children` of a `Button` — `control: "text"`.
- **Elements** — a `ReactNode` prop that holds an icon, an adornment, or an action — a `select` whose `options` are labels and whose `mapping` resolves each to the element. The built-in empty choice covers the unset case.
- **Regions and other content** — a prop that holds composed content, such as a layout region, a footer, or `children` that are other components; a prop that takes only an element, such as `Tooltip`'s `children`; and a union with a render function, such as `Field`'s `children` — `control: false`.
- **Override-API props** (`className`, `slots`, `slotProps`, `ref`, `render`) — `control: false`, keeping the prop-table row without an unusable control.
- **Event handlers** — `fn()` from `storybook/test`, so calls show in the Actions panel and an interaction test can verify the handler ran.

A unit test fails when a story on a docs page has no control for a `ReactNode` or `ReactElement` prop of `meta.component`.

#### Dev story

`__stories__/<name>.dev.stories.tsx`, optional, shares the main story's title (e.g. `Building blocks/Buttons/Button`) and sets `tags: ["development", "!autodocs", "!manifest"]` in its meta. `!autodocs` and `!manifest` keep its stories out of the consumer docs and out of what the MCP server serves. `development` hides them from the sidebar by default — select the tag in the sidebar's tag filter to show them — and marks them with a "Dev" badge. Storybook merges files with the same title into one entry, so a dev story's export name must differ from the main story's and carry its context, e.g. `CustomizationViaSlotPropsClassName` in `customization.dev.stories.tsx`.

The tag is `development` rather than `dev` because Storybook already uses `dev` as a built-in tag on every story.

A dev story serves any development, testing, or debugging need, so add them freely — e.g. reproduce a bug in a dev story and use it to confirm the fix, rather than reaching for the Dextinity demo or a consuming project.

#### Pattern pages

A pattern page has the title `Patterns/<Name>`, named in sentence case after the part of an application it covers. It explains when to use which component and how to combine them, and links to the docs pages of the components it uses. It states what to do, not why. A pattern from the design system draft is a story file in `src/patterns/<pattern>/__stories__/`, laid out with the components of [`src/storybook/patterns/PatternPage.tsx`](src/storybook/patterns/PatternPage.tsx) and with play functions for its live examples. Any other pattern page is an MDX page in `src/docs/patterns/`, with its examples as stories in `src/docs/patterns/__stories__/`, tagged `["!dev", "!autodocs", "!manifest"]`.

## Development

The package has two dev-pm scripts:

| Name                     | What it does                                                      |
| ------------------------ | ----------------------------------------------------------------- |
| `dextinity-ui`           | `vite build --watch` and `tsc --watch` — rebuild `lib/` on change |
| `storybook-dextinity-ui` | `storybook dev -p 26648 --no-open`                                |

The `@dextinity-ui` group starts `dextinity-ui`. Start `storybook-dextinity-ui` on its own, or with the `@storybook` group. The Storybook then runs at `http://localhost:26648`.

### Workbench

The Workbench, `Workbench/Shell`, shows clickable prototypes of whole apps (`Workbench/Prototypes`) so that they behave like the app in the browser: by default a prototype fills all the room below the Workbench's toolbar and follows the window's width; a viewport preset or size puts it in a frame on a canvas instead, whose width its media queries see. Open it on its own at `http://localhost:26648/iframe.html?id=workspace-shell--shell&viewMode=story`.

- The Prototypes tab lists the prototypes with their pages and opens a page in one click. The Storybook tab shows Storybook's own UI, unchanged, so the stories, docs, and controls are the same as in the Storybook.
- The toolbar has one button with a menu each for the viewport, color scheme, brand, and density, and buttons to reload and to open in a new tab. Drag the frame's edges to resize it.
- The Component tool of Inspect (key `I`) turns the prototype into a picker: it highlights the innermost component with a story under the pointer, or the part of it under the pointer, such as the input of a `FilterBar` (a slot, read from its `dextinity<Component>__<part>` class), and its label lists the components with a story around it and the interactive parts between, such as the item around the label of a `SideNav` item. `ArrowUp` or `[` moves the highlight to the enclosing part or component, `ArrowDown` or `]` back in, also while a field of the page had the focus. A click opens the highlighted component's story in the Storybook tab, for a part the story of its component, and the back button returns to the prototype page it was picked on. The picker blocks the page's pointer handlers, but its CSS hover styles still show.
- In the Review mode, Designer Notes pins notes to elements of the page, and Edit texts changes the page's texts in place. Each opens a sidebar next to the frame that lists what it collected on all pages and opens a page and its element in one click. The frame keeps at least 480 pixels of width: next to the sidebar, the prototypes panel covers the frame instead of taking room, and in a window too small for that, the sidebar itself covers the frame, starts closed, and opens with the sidebar button next to the tools. The notes copy as Markdown, and each note posts as a comment or goes to Claude when the page around the Workbench provides `window.dextinityWorkbenchHost.comments` (see [`workbenchHost.ts`](src/storybook/workspace/workbenchHost.ts)), else it is copied to the clipboard. The text changes copy as a list, or the ones with "Create code request" on as a request to change the prototypes' code. Notes and text changes are kept in the browser's `localStorage` only: other people and other devices don't see them until they are posted or sent, and clearing the site data removes them.

Work in progress goes into `Workbench/Canvas` ([`src/storybook/workspace/__stories__/WorkspaceCanvas.stories.tsx`](src/storybook/workspace/__stories__/WorkspaceCanvas.stories.tsx)). The `design-workspace` skill in [`skills/design-workspace/`](../../skills/design-workspace/SKILL.md) covers adding prototypes and keeping a shareable link to the Workbench up to date.

## Testing

Test the behavior and contracts a consumer depends on, not the implementation. Each test protects one such behavior; anything written only for coverage, or that just restates the type checker or the implementation, is left out.

What to test, and with which kind of test:

- **Utility logic** — a unit test (`unit` project, `jsdom`) in the `__tests__/` folder next to the utility, exercising it directly in isolation.
- **A component's render contract** — the class names and `data-*` attributes consumers style and target — a unit test in the `__tests__/` folder next to the component. Assert the contract, not the styles it produces.
- **A type-only contract** — typing with no runtime behavior, such as slot-prop inference — a compile-time test (`@ts-expect-error` on what must not compile), caught by `tsc`.
- **Component behavior** — click, keyboard, focus, disabled — a Storybook interaction test (a story's `play` function), run in a real browser.

Not worth a test:

- **That a component renders** — every story already runs as a browser test, so a rendering story is the coverage.
- **Appearance** — colors, sizes, spacing — reviewed visually in the stories, never asserted, with two exceptions:
    - Forced colors (see [Forced colors](#forced-colors)): nobody reviews the stories in a Windows contrast theme, so the stories tagged `forced-colors` run again in the `storybook-forced-colors` project with forced colors emulated and assert that edges, focus rings, and selected states stay visible.
    - Popups on docs pages (see [Stories](#stories)): nobody opens every popup on every docs page, so the stories shown on docs pages run again in the `storybook-docs-popups` project, in a frame like the docs page's. After a story's play function, it opens the popups of the story's first triggers, once with the trigger near the window's top and once at its bottom, and asserts that the frame neither cuts one off nor shrinks it. It only clicks the first six triggers that announce a popup (`aria-haspopup` or `role="combobox"`) and doesn't hover, so a tooltip, or a modal overlay that a plain button opens, is only checked when the story starts with it open.
- **Dev-local tooling** — story-only helpers — a failure is loud and local. Exception: code whose regression is silent or reaches consumers, such as the class-name mapping in `src/cssModules/`.

Run from `packages/ui`: `pnpm run test:unit`, `pnpm run test:storybook`, and `pnpm run test:watch`.

## Theme

Components read their colors, metrics, and font family from CSS custom properties (`var(--dextinity-button-…)`, `var(--dextinity-color-…)`, `var(--dextinity-density-…)`) with **no fallback** — an unthemed component renders visibly unstyled rather than silently drifting to a default. There is no runtime JS theme object. How applications use and override the tokens is in [Foundations → Theme → Overview](src/docs/theme/Overview.mdx).

### Token layers

The tokens live in SCSS partials under [`src/theme/`](src/theme), composed into the `Theme` module with `@use` and wrapped in a single `@layer dextinity`. Each layer references only the layers before it:

1. **Brand** (`_brand.scss`) — hues and chromas (primary, secondary, neutral tint, success, danger), font families, display weight and tracking, label case, control radius, and the radius factor. The brands `dextinity` and `ai-hub` are built in.
2. **Primitives** (`_primitives.scss`) — 11-stop OKLCH scales on a fixed lightness curve, computed from the brand's hue and chroma; spacing and radii.
3. **Semantic** (`_semantic.scss`) — surfaces, text, lines, accent, status, material (glass, blur, grain, light fields), and shadows, per color scheme (light, dark, high contrast). High contrast turns light and glass off and lines on.
4. **Typography, motion, density, layout, layers** (`_typography.scss`, `_motion.scss`, `_density.scss`, `_layout.scss`, `_layers.scss`) — text styles and the font-weight scale, one easing with three durations (reduced motion keeps only short fades), fixed metrics per density level, the page layout rhythm, and the stacking order of overlays.
5. **Component tokens** — see below.

The icon variables aren't part of these layers: they ship as a separate stylesheet, see [Icons](#icons).

Components use semantic, material, motion, density, and their own component tokens — never primitives. The prop-value types live in [`src/theme/types.ts`](src/theme/types.ts).

Every derived token is declared on each theme boundary (`[data-dextinity-color-scheme]`), so a nested `Theme` with another brand, color scheme, or density resolves all tokens against its own values.

### Component tokens

Each component declares the decisions a theme may override — colors, radius, heights, paddings, shadows — in a `tokens` mixin in `src/components/<feature>/<ComponentName>.tokens.scss` (or `src/table/<feature>/` for a component of the `@dextinity/ui/table` entry point), next to its `<ComponentName>.module.scss`, named `--dextinity-<component>-<property>`, and its module stylesheet reads only those plus generic tokens such as the focus ring and motion. [`src/theme/_components.scss`](src/theme/_components.scss) `@use`s each tokens file and includes its mixin in the `scope.component-tokens` block. A token is defined in the folder of the component its name starts with, and other components can read it: `IconButton` uses the `--dextinity-button-…` colors from `Button.tokens.scss`. A `//` comment directly above a token becomes its description in the docs.

The docs page lists the tokens of the component's stylesheet and of the internal parts it imports, and the tokens that their values read. [`.storybook/componentTokens.ts`](.storybook/componentTokens.ts) reads them from the compiled stylesheets. It follows the component's imports of modules that no entry point ([`src/index.ts`](src/index.ts), [`src/table/index.ts`](src/table/index.ts)) exports a value from, such as `Calendar`, and stops at exported components, which list their tokens on their own page. The MCP server gives agents the same list in the component's description. A page whose tokens no component tokens file declares, such as the theme's font tokens on the Typography page, lists them in `parameters.tokens` instead. An internal part holds only what all its users need; an extra that only some components use is its own part, which only those components import.

A component token whose value is a shared decision points at the semantic token instead of repeating its value, e.g. `var(--dextinity-opacity-disabled)`, `var(--dextinity-color-fill-hover)`, or `var(--dextinity-material-edge-shadow)`, so a theme that changes the decision changes it everywhere. Styles that several module stylesheets share are mixins: the eyebrow label in [`src/theme/_textStyles.scss`](src/theme/_textStyles.scss) and shared animations in [`src/theme/_keyframes.scss`](src/theme/_keyframes.scss).

Stylelint (`pnpm run lint:stylelint`, part of `lint`) keeps literal values out of the module stylesheets: a `z-index`, `font-weight`, `font-size`, `opacity` or `border-radius` with a number, and any hex, named or function color, is an error there. Such a value belongs in a tokens file. A literal that is part of a drawing rather than a design decision, such as the corners of an illustration, stays in the module stylesheet with a `stylelint-disable` comment that gives the reason after `--`. Stories and the Storybook setup are not checked.

A value that differs per color scheme is a token too, never a `[data-dextinity-color-scheme="…"]` selector in the module stylesheet: such a selector also matches inside a nested `Theme` with another color scheme. The tokens file declares the other values in a `high-contrast-tokens` mixin, or a `dark-tokens` mixin for the dark and high-contrast color schemes, and `_components.scss` includes them in the `scope.high-contrast-component-tokens` and `scope.dark-component-tokens` blocks, which declare them on every theme boundary of that color scheme. A part the default color schemes don't draw, such as an outline only high contrast shows, gets a token whose default draws nothing (`0 0 transparent` for a box shadow); a value that only replaces another one in a color scheme defaults to `initial` and is read with the other one as the fallback.

### Forced colors

Forced colors (e.g. a Windows contrast theme) replace every color with the user's system colors, drop box shadows, and turn background colors into the canvas, so edges, focus rings, selected states, and shapes drawn with box shadows or backgrounds disappear. Every component brings them back with the mixins in [`src/theme/_forcedColors.scss`](src/theme/_forcedColors.scss): `edge` for an edge drawn with a box shadow, `separator` for a dividing line, `focus-ring` next to every `--dextinity-focus-ring`, `selected` for a selected, checked, or current item, `fill` for a shape such as a dot, a bar, or a thumb, `surface` for a part with its own background, e.g. a badge, and `backdrop` for the backdrop behind a modal layer. Inside a `selected` item the mixins swap to the highlight colors, so a dot, an edge, or a checkbox stays visible on the highlight. They use system colors (`CanvasText`, `Highlight`, `HighlightText`, `GrayText`), which forced colors keep. Check a new component with forced colors emulated (Chrome DevTools: Rendering → Emulate CSS media feature `forced-colors`).

### Brands

A brand is a CSS block on `[data-dextinity-brand="<name>"]` that sets the `--dextinity-brand-*` tokens — and, optionally, replaces icons — selected through `Theme`'s `brand` prop:

```css
[data-dextinity-brand="acme"] {
    --dextinity-brand-primary-hue: 18;
    --dextinity-brand-primary-chroma: 0.21;
    --dextinity-brand-font-family-text: "Source Sans 3", sans-serif;
    --dextinity-brand-radius-control: 999px;
    --dextinity-icon-search: url("./icons/acme-search.svg#icon");
}
```

### Selecting a color scheme, brand, and density

`Theme` selects the color scheme, brand, and density.
It reads only its props (see [Server rendering](#server-rendering)), so switching, OS-scheme resolution, and preventing the first-paint flash on SSR stay in consumer code.

## Icons

`Icon` shows an SVG file from [`svg/`](svg) as a CSS mask, filled with the current text color.
[`icons.css`](icons.css) defines one variable per icon, `--dextinity-icon-<name>`, and projects override these variables in their own stylesheet, like the other tokens — for the whole application, for a brand, or for one part of the page.
An icon that keeps its own colors, such as a logo, uses `--dextinity-colored-icon-<name>` instead, and `Icon` shows it as a background image, ignoring the text color.
The Dextinity mark comes in both forms: `dextinity` in the text color, `dextinity-color` in the brand colors.
So does the filled mark, the app icon like the favicon: `dextinity-filled`, a rounded square in the text color with the mark cut out, and `dextinity-filled-color`, the white mark on the brand gradient.
In the high-contrast color scheme and in forced colors, `icons.css` unsets `--dextinity-colored-icon-dextinity-color` and `--dextinity-colored-icon-dextinity-filled-color` and points `--dextinity-icon-dextinity-color` and `--dextinity-icon-dextinity-filled-color` to their flat forms, so the logo follows the text color; do the same for a colored icon of your own that has a flat form.

`icons.css` ships as it is, outside the Vite build: Vite's library mode puts every file that a `url()` refers to into the CSS as a `data:` URL, so all icons would be in every application's CSS. The application's bundler resolves the URLs instead, and the browser loads only the icons that it shows. Each URL ends in `#icon`, because the application's Vite doesn't inline a file whose URL has a fragment either.

An icon is 18px. Components size their nested icons through `--dextinity-icon-size`, and `Icon`'s `size` prop picks one of the sizes `small` (18px), `default` (20px), and `large` (24px).

The icon set is the one of the Dextinity admin design: lines on a 24×24 grid with a 1.5 stroke, round ends, and no duotone fills. The names are full words in kebab case, without abbreviations, e.g. `chevron-down`, `trash`, `star-fill`, and the Storybook groups them by category in "Foundations → Icons → All icons". Earlier names — the names of the COMET icon set and the earlier names of this package, e.g. `delete` or `warning` — still work: `deprecatedIconAliases` in [`iconRegistry.ts`](src/components/icon/iconRegistry.ts) maps each one to its icon. For an earlier name, `Icon` reads the variable of that name and falls back to the variable of the icon, so a project icon or override under the earlier name still wins. Use the icon's name in new code.

### Adding an icon

1. Prepare the SVG file. The icons are lines on a 24×24 grid with a 1.5 stroke and round ends, so its root element is `<svg xmlns="http://www.w3.org/2000/svg" id="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">`; for any other grid, ask for a 24×24 version instead of scaling it. A solid part uses `fill="currentColor"`; a cut-out in it uses a `<mask>`.
2. Save it as `svg/<name>.svg`, with a name of full words in kebab case, for example `chevron-right.svg`.
3. Add the name to `defaultIconNames` in [`iconRegistry.ts`](src/components/icon/iconRegistry.ts), its search terms to [`iconSearchTerms.ts`](src/docs/theme/__stories__/iconSearchTerms.ts), its category to [`iconCategories.ts`](src/docs/theme/__stories__/iconCategories.ts), and its variable to `icons.css`: `--dextinity-colored-icon-<name>` when the icon keeps its own colors, `--dextinity-icon-<name>` otherwise. [`iconSet.test.ts`](src/components/icon/__tests__/iconSet.test.ts) fails when the SVG files, the variables, and the names don't match.
