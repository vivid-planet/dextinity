# @dextinity/no-false-prop-default

📝 Disallow defaulting a destructured prop of a component to `false`.

<!-- end auto-generated rule header -->

An omitted boolean prop is `undefined`, which is already falsy, so a `false` default adds nothing. Boolean flag props are optional and have no default, see the [React coding guidelines](https://github.com/vivid-planet/dextinity/blob/main/rules/coding-guidelines/react.instructions.md#props). Where a value of type `boolean` is needed, for example in an owner state, compare with `=== true`.

The rule checks the props of functions whose name starts with an uppercase letter and of functions passed to `forwardRef` or `memo`.

The rule only reports a `false` default. Any other default stays allowed, including `true` for an optional prop that is on unless turned off, e.g. `modal = true`.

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

```tsx
function Drawer({ modal = true }: DrawerProps) {
    return <Dialog modal={modal} />;
}
```

When a component passes the prop on to a component whose default is `true`, for example `modal` of a Base UI dialog, pass `false` explicitly there instead.

## Presets

Not enabled in a preset. `@dextinity/ui` enables it as `error`.
