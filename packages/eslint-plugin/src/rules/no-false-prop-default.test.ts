import { RuleTester } from "eslint";

import { noFalsePropDefault } from "./no-false-prop-default.js";

const ruleTester = new RuleTester({ languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } } });

const errors = [{ message: "Don't default a boolean prop to `false`: an omitted prop is already falsy. Remove the default." }];

ruleTester.run("can't default a prop to false", noFalsePropDefault, {
    valid: [
        { code: "function Button({ disabled }) { return null; }" },
        { code: "function Button({ disabled = true }) { return null; }" },
        { code: 'function Button({ variant = "text" }) { return null; }' },
        { code: "function useControl({ disabled = false }) { return disabled; }" },
        { code: "const useControl = ({ disabled = false }) => disabled;" },
        { code: "items.map(({ selected = false }) => selected);" },
    ],
    invalid: [
        { code: "function Button({ disabled = false }) { return null; }", errors },
        { code: "const Button = ({ disabled = false }) => null;", errors },
        { code: "const Button = function ({ disabled = false }) { return null; };", errors },
        { code: "const Button = forwardRef(function Button({ disabled = false }, ref) { return null; });", errors },
        { code: "const Button = forwardRef(({ disabled = false }, ref) => null);", errors },
        { code: "const Button = React.memo(({ disabled = false }) => null);", errors },
        { code: "function Button({ disabled: isDisabled = false, open = false }) { return null; }", errors: [...errors, ...errors] },
    ],
});
