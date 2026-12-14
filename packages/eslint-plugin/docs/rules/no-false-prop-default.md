# @dextinity/no-false-prop-default

📝 Disallow defaulting a destructured prop of a component to `false`.

<!-- end auto-generated rule header -->

An omitted boolean prop is `undefined`, which is already falsy, so a `false` default adds nothing. Boolean flag props are optional and have no default, see the [React coding guidelines](https://github.com/vivid-planet/dextinity/blob/main/rules/coding-guidelines/react.instructions.md#props). Where a value of type `boolean` is needed, for example in an owner state, compare with `=== true`.

The rule checks the props of functions whose name starts with an uppercase letter and of functions passed to `forwardRef` or `memo`.

## Examples

Code that fails:

```tsx
function Checkbox({ disabled = false }: CheckboxProps) {
    return <input type="checkbox" disabled={disabled} />;
}
```

Code that passes:

```tsx
function Checkbox({ disabled }: CheckboxProps) {
    return <input type="checkbox" disabled={disabled} />;
}
```

When a component passes the prop on to a component whose default is `true`, for example `modal` of a Base UI dialog, pass `false` explicitly there instead.

## Presets

Not enabled in a preset. `@dextinity/ui` enables it as `error`.
