# @comet/brevo-admin

## 11.0.0-beta.1

### Patch Changes

- Updated dependencies [142b5fe]
- Updated dependencies [739e789]
- Updated dependencies [fe2eb9b]
- Updated dependencies [768eb6b]
- Updated dependencies [32cd230]
- Updated dependencies [1b00ebf]
- Updated dependencies [6d6f0dd]
- Updated dependencies [389b5d3]
- Updated dependencies [830c309]
- Updated dependencies [770050c]
- Updated dependencies [479ae6e]
- Updated dependencies [fe2eb9b]
- Updated dependencies [14fea0e]
    - @dextinity/cms-admin@11.0.0-beta.1
    - @dextinity/admin@11.0.0-beta.1
    - @dextinity/admin-icons@11.0.0-beta.1

## 11.0.0-beta.0

### Major Changes

- 6d28f1e: Require Apollo Client v4

    Update `@apollo/client` to v4 and add `rxjs`, which Apollo Client v4 requires as a peer dependency:

    ```sh
    npm install @apollo/client@^4.3.5 rxjs@^7.8.2
    ```

    The APIs that accept an `ApolloClient` or pass Apollo errors to your code use the Apollo Client 4 types now: `ApolloClient` has no type parameter, and errors are typed as `ErrorLike` instead of `ApolloError`.

    See the [migration guide](https://cms-docs.dextinity.com/docs/migration-guide/migration-from-v10-to-v11) for the required changes.

- a9b5b3f: Upgrade React Router to v8

    `@dextinity/brevo-admin` requires `react-router` v8 and React 19.2.7 or later. `react-router-dom` is no longer needed.

    Register the Brevo pages with the new master menu route shape of `@dextinity/cms-admin`:

    ```diff
    - route: { path: "/newsletter/email-campaigns", component: CampaignsPage },
    + route: { path: "/newsletter/email-campaigns", element: <CampaignsPage /> },
    ```

    See the [migration guide](https://cms-docs.dextinity.com/docs/migration-guide/migration-from-v10-to-v11) for all required changes.

- 3a6c789: Require the `@dextinity/*` packages they build on as peer dependencies

    The packages no longer install other `@dextinity/*` packages as their own dependencies, so a project always uses a single version of each package. Install the following packages in your project if you use the package that requires them:

    | Package                      | Requires                                                             |
    | ---------------------------- | -------------------------------------------------------------------- |
    | `@dextinity/admin`           | `@dextinity/admin-icons`                                             |
    | `@dextinity/admin-date-time` | `@dextinity/admin`, `@dextinity/admin-icons`                         |
    | `@dextinity/admin-rte`       | `@dextinity/admin`, `@dextinity/admin-icons`                         |
    | `@dextinity/cms-admin`       | `@dextinity/admin`, `@dextinity/admin-icons`, `@dextinity/admin-rte` |
    | `@dextinity/brevo-admin`     | `@dextinity/admin`, `@dextinity/admin-icons`, `@dextinity/cms-admin` |
    | `@dextinity/brevo-api`       | `@dextinity/cms-api`                                                 |
    | `@dextinity/site-nextjs`     | `@dextinity/site-react`                                              |

    See the [migration guide](https://cms-docs.dextinity.com/docs/migration-guide/migration-from-v10-to-v11) for the required changes.

- 7c4f8db: Require Node 24.15 or newer

    Update the Node version of your project to 24.15 or newer, for example in `.nvmrc`, Dockerfiles and the CI configuration.

- 1bb3f9e: Require `react-intl` v12

    Older `react-intl` versions declare a peer dependency on TypeScript 5, which blocks the update to TypeScript 6.

    `react-intl` v12 requires React 18 or later, so the admin packages drop support for React 16 and 17.

    `react-intl` v12 types messages created with `defineMessage` or `defineMessages`: without a type parameter, a message accepts no values. Declare the values of messages that take any:

    ```ts
    const headingMessage = defineMessage<{ level: number }>({ id: "heading", defaultMessage: "Heading {level}" });
    ```

    `messages.networkError` and `messages.unknownError` from `@dextinity/admin` are typed accordingly and require the `strong` tag as value.

    See the [migration guide](https://cms-docs.dextinity.com/docs/migration-guide/migration-from-v10-to-v11) for all required changes.

### Patch Changes

- 03d2c7e: Publish modern JavaScript instead of ES5

    The admin packages are now built with Babel 8, which compiles for the browserslist `defaults` query instead of ES5 when no targets are set. Your admin's bundler still transpiles the code for the browsers your project supports.

- b818a3b: Type `input2State` and `exportTargetGroupOptions.exportFields[].renderValue` with the project's additional attributes

    `createBrevoContactsPage`, `createBrevoTestContactsPage` and `createTargetGroupsPage` are now generic over the data queried with `additionalAttributesFragment` and `nodeFragment`.
    The type is inferred from the callbacks, so a callback can declare its concrete fragment type without failing under `strictFunctionTypes`:

    ```ts
    createTargetGroupsPage({
        exportTargetGroupOptions: {
            additionalAttributesFragment,
            exportFields: [{ renderValue: (row: GQLBrevoContactAttributesFragment) => row.attributes.FIRSTNAME, headerName: "First name" }],
        },
        nodeFragment,
        input2State: (values?: GQLTargetGroupFiltersFragment & { title: string }) => ({ title: values?.title ?? "", filters: values?.filters }),
    });
    ```

- 56bdd06: Make the fields of `BrevoApiCampaignStatistics` nullable

    Version 6 of the Brevo SDK (`@getbrevo/brevo`) reports every campaign statistic as `number | null`.
    The `brevoEmailCampaignStatistics` query now returns `null` for a statistic that Brevo doesn't report, instead of failing with a non-nullable field error.
    The email campaign statistics page in the admin shows "–" for such a value.

    If your project queries `brevoEmailCampaignStatistics` itself, handle `null` for each statistic:

    ```ts
    // Before
    const failedDeliveries = statistics.sent - statistics.delivered;

    // After
    const failedDeliveries = statistics.sent !== null && statistics.delivered !== null ? statistics.sent - statistics.delivered : null;
    ```

- Updated dependencies [d147db7]
- Updated dependencies [6d28f1e]
- Updated dependencies [c0c3e67]
- Updated dependencies [c0c3e67]
- Updated dependencies [739fd54]
- Updated dependencies [ba6fb5e]
- Updated dependencies [65fc855]
- Updated dependencies [03d2c7e]
- Updated dependencies [a9b5b3f]
- Updated dependencies [c0c3e67]
- Updated dependencies [c0c3e67]
- Updated dependencies [d89cace]
- Updated dependencies [caa88a2]
- Updated dependencies [7782d10]
- Updated dependencies [20d23ff]
- Updated dependencies [6798ae4]
- Updated dependencies [af6ce2b]
- Updated dependencies [d253011]
- Updated dependencies [d2648ed]
- Updated dependencies [a9b5b3f]
- Updated dependencies [d9175f8]
- Updated dependencies [0d1a9d1]
- Updated dependencies [a8cd689]
- Updated dependencies [6b72864]
- Updated dependencies [dc8cde0]
- Updated dependencies [d65999b]
- Updated dependencies [3a6c789]
- Updated dependencies [ab05763]
- Updated dependencies [6b72864]
- Updated dependencies [e2f33de]
- Updated dependencies [e587809]
- Updated dependencies [b620b70]
- Updated dependencies [f0b0c7f]
- Updated dependencies [32c98b1]
- Updated dependencies [cb27af1]
- Updated dependencies [0b23b9d]
- Updated dependencies [23edd18]
- Updated dependencies [5a068ed]
- Updated dependencies [2035487]
- Updated dependencies [8dd37db]
- Updated dependencies [bca815e]
- Updated dependencies [96302aa]
- Updated dependencies [f4d20f6]
- Updated dependencies [7c4f8db]
- Updated dependencies [1bb3f9e]
- Updated dependencies [bfdb690]
- Updated dependencies [6b72864]
- Updated dependencies [aa2e29c]
- Updated dependencies [f181dd4]
- Updated dependencies [14cf037]
- Updated dependencies [1804798]
- Updated dependencies [9ec8531]
- Updated dependencies [d7ac4d8]
- Updated dependencies [69ce735]
- Updated dependencies [a7a6fbd]
- Updated dependencies [c5461bb]
- Updated dependencies [66dd4a5]
- Updated dependencies [1cf8b86]
- Updated dependencies [5e139a4]
- Updated dependencies [0c6f6fa]
- Updated dependencies [c2b588d]
    - @dextinity/cms-admin@11.0.0-beta.0
    - @dextinity/admin@11.0.0-beta.0
    - @dextinity/admin-icons@11.0.0-beta.0

## 10.17.0

### Patch Changes

- Updated dependencies [d89cace]
- Updated dependencies [0d1a9d1]
- Updated dependencies [a8cd689]
- Updated dependencies [6b72864]
- Updated dependencies [dc8cde0]
- Updated dependencies [d65999b]
- Updated dependencies [ab05763]
- Updated dependencies [6b72864]
- Updated dependencies [e2f33de]
- Updated dependencies [e587809]
- Updated dependencies [23edd18]
- Updated dependencies [bfdb690]
- Updated dependencies [6b72864]
- Updated dependencies [aa2e29c]
- Updated dependencies [f181dd4]
- Updated dependencies [14cf037]
- Updated dependencies [9ec8531]
- Updated dependencies [d7ac4d8]
- Updated dependencies [69ce735]
- Updated dependencies [a7a6fbd]
- Updated dependencies [c5461bb]
- Updated dependencies [66dd4a5]
- Updated dependencies [1cf8b86]
- Updated dependencies [5e139a4]
- Updated dependencies [0c6f6fa]
- Updated dependencies [c2b588d]
    - @dextinity/admin@10.17.0
    - @dextinity/cms-admin@10.17.0
    - @dextinity/admin-icons@10.17.0

## 10.16.0

### Patch Changes

- Updated dependencies [e91490a]
- Updated dependencies [e91490a]
- Updated dependencies [681bc57]
- Updated dependencies [bf7ec52]
- Updated dependencies [4a1d83d]
- Updated dependencies [0dcec9b]
- Updated dependencies [2b61fef]
- Updated dependencies [495ec2e]
- Updated dependencies [f4cbd70]
- Updated dependencies [0b43115]
- Updated dependencies [25a2c8e]
    - @dextinity/cms-admin@10.16.0
    - @dextinity/admin@10.16.0
    - @dextinity/admin-icons@10.16.0

## 10.15.0

### Minor Changes

- 9918560: Send Brevo email campaigns in the background and add a `FAILED` sending state

    Sending a large campaign with `sendBrevoEmailCampaignNow` could exceed the gateway timeout. The mutation now returns right after setting the campaign to `SCHEDULED`, and the campaign is sent in the background. If sending fails, or the campaign has no target group to send to, the campaign is set to `FAILED`.

    The admin shows failed campaigns with a red indicator, and they can be edited and sent again.

### Patch Changes

- Updated dependencies [c6ce8a8]
- Updated dependencies [41492ce]
- Updated dependencies [d9c1a9b]
    - @dextinity/cms-admin@10.15.0
    - @dextinity/admin@10.15.0
    - @dextinity/admin-icons@10.15.0

## 10.14.0

### Patch Changes

- edd15dd: Show an alert on the Brevo config page when the data from Brevo can't be loaded

    Previously, the config page opened an error dialog saying only "Internal Server Error" when the senders or double opt-in templates couldn't be loaded from Brevo, for instance because the API key is invalid.
    Now the page shows an alert that points to the API key and the authorized IP addresses in Brevo instead.

- Updated dependencies [de4cc90]
- Updated dependencies [de4cc90]
- Updated dependencies [c586a3d]
- Updated dependencies [def6e3e]
- Updated dependencies [e6909e2]
- Updated dependencies [e131e00]
- Updated dependencies [da2f8e6]
- Updated dependencies [5db7734]
- Updated dependencies [1595266]
- Updated dependencies [1595266]
- Updated dependencies [45cb8e2]
    - @dextinity/cms-admin@10.14.0
    - @dextinity/admin-icons@10.14.0
    - @dextinity/admin@10.14.0

## 10.13.1

### Patch Changes

- Updated dependencies [b6fde8f]
    - @dextinity/admin@10.13.1
    - @dextinity/cms-admin@10.13.1
    - @dextinity/admin-icons@10.13.1

## 10.13.0

### Patch Changes

- Updated dependencies [ad3f6d5]
- Updated dependencies [46a1a08]
- Updated dependencies [b16df0b]
    - @dextinity/cms-admin@10.13.0
    - @dextinity/admin@10.13.0
    - @dextinity/admin-icons@10.13.0

## 10.12.0

### Patch Changes

- Updated dependencies [1b288ab]
- Updated dependencies [2735896]
- Updated dependencies [eb77fc2]
- Updated dependencies [ffcbdd7]
- Updated dependencies [3d1fb7c]
    - @dextinity/cms-admin@10.12.0
    - @dextinity/admin@10.12.0
    - @dextinity/admin-icons@10.12.0

## 10.11.0

### Patch Changes

- Updated dependencies [05ea45d]
- Updated dependencies [3e0526b]
- Updated dependencies [5bb4070]
- Updated dependencies [75ebfd4]
- Updated dependencies [a6f647b]
- Updated dependencies [43ee19a]
- Updated dependencies [8a645b7]
- Updated dependencies [43ee19a]
- Updated dependencies [96bf6f1]
- Updated dependencies [c5f02ac]
- Updated dependencies [f423240]
    - @dextinity/cms-admin@10.11.0
    - @dextinity/admin@10.11.0
    - @dextinity/admin-icons@10.11.0

## 10.10.0

### Patch Changes

- Updated dependencies [d44bdd0]
- Updated dependencies [7f5eefe]
- Updated dependencies [bfc162a]
- Updated dependencies [c1ac227]
- Updated dependencies [245faa3]
- Updated dependencies [c6b573b]
- Updated dependencies [98499dd]
- Updated dependencies [43461dd]
- Updated dependencies [4bd97fa]
- Updated dependencies [8ca42f5]
- Updated dependencies [6683f95]
- Updated dependencies [a607533]
- Updated dependencies [fdce21f]
- Updated dependencies [7a121f1]
- Updated dependencies [ad1ad05]
    - @dextinity/cms-admin@10.10.0
    - @dextinity/admin@10.10.0
    - @dextinity/admin-icons@10.10.0

## 10.9.1

### Patch Changes

- @dextinity/cms-admin@10.9.1
- @dextinity/admin@10.9.1
- @dextinity/admin-icons@10.9.1

## 10.9.0

### Patch Changes

- Updated dependencies [13838dc]
- Updated dependencies [58aef82]
- Updated dependencies [f899c6b]
- Updated dependencies [f486058]
- Updated dependencies [847b2a0]
- Updated dependencies [fad8ab4]
- Updated dependencies [013a03f]
- Updated dependencies [be674a9]
- Updated dependencies [e9067c3]
- Updated dependencies [1c29104]
- Updated dependencies [e84ba03]
    - @dextinity/cms-admin@10.9.0
    - @dextinity/admin@10.9.0
    - @dextinity/admin-icons@10.9.0

## 10.8.0

### Patch Changes

- 8c41f26: Allow typing the email campaign schedule date

    The schedule field used the deprecated `FinalFormDateTimePicker` from `@dextinity/admin-date-time`, which renders a read-only input, so the date and time could only be picked from the calendar. It now uses `DateTimePickerField` from `@dextinity/admin`, which accepts keyboard input.

    `@dextinity/brevo-admin` no longer depends on `@dextinity/admin-date-time`.

- Updated dependencies [f9ba8df]
- Updated dependencies [350294d]
- Updated dependencies [748dd34]
- Updated dependencies [9109aa3]
- Updated dependencies [f9ba8df]
    - @dextinity/cms-admin@10.8.0
    - @dextinity/admin@10.8.0
    - @dextinity/admin-icons@10.8.0

## 10.7.0

### Patch Changes

- Updated dependencies [ae93af6]
- Updated dependencies [33cfcdd]
- Updated dependencies [320f47a]
- Updated dependencies [0ba6e01]
    - @dextinity/cms-admin@10.7.0
    - @dextinity/admin@10.7.0
    - @dextinity/admin-date-time@10.7.0
    - @dextinity/admin-icons@10.7.0

## 10.6.0

### Patch Changes

- Updated dependencies [65d5f1c]
    - @dextinity/cms-admin@10.6.0
    - @dextinity/admin@10.6.0
    - @dextinity/admin-date-time@10.6.0
    - @dextinity/admin-icons@10.6.0

## 10.5.1

### Patch Changes

- Updated dependencies [d800488]
- Updated dependencies [9cbbd61]
- Updated dependencies [97fd75d]
    - @dextinity/cms-admin@10.5.1
    - @dextinity/admin@10.5.1
    - @dextinity/admin-date-time@10.5.1
    - @dextinity/admin-icons@10.5.1

## 10.5.0

### Patch Changes

- Updated dependencies [0be2f59]
- Updated dependencies [ceca60a]
    - @dextinity/cms-admin@10.5.0
    - @dextinity/admin@10.5.0
    - @dextinity/admin-date-time@10.5.0
    - @dextinity/admin-icons@10.5.0

## 10.4.0

### Patch Changes

- Updated dependencies [4b9ead5]
- Updated dependencies [4b9ead5]
- Updated dependencies [b6cbbd9]
- Updated dependencies [a00f0b2]
    - @dextinity/cms-admin@10.4.0
    - @dextinity/admin@10.4.0
    - @dextinity/admin-date-time@10.4.0
    - @dextinity/admin-icons@10.4.0

## 10.3.0

### Patch Changes

- Updated dependencies [504c97f]
- Updated dependencies [12be273]
- Updated dependencies [4d6408f]
- Updated dependencies [876887b]
- Updated dependencies [0c211e9]
- Updated dependencies [ddea65d]
- Updated dependencies [66cb98a]
    - @dextinity/cms-admin@10.3.0
    - @dextinity/admin@10.3.0
    - @dextinity/admin-date-time@10.3.0
    - @dextinity/admin-icons@10.3.0

## 10.2.0

### Patch Changes

- Updated dependencies [7f9e1f7]
- Updated dependencies [edf2027]
- Updated dependencies [30fad2a]
    - @dextinity/cms-admin@10.2.0
    - @dextinity/admin@10.2.0
    - @dextinity/admin-date-time@10.2.0
    - @dextinity/admin-icons@10.2.0

## 10.1.0

### Patch Changes

- @dextinity/admin@10.1.0
- @dextinity/admin-date-time@10.1.0
- @dextinity/admin-icons@10.1.0
- @dextinity/cms-admin@10.1.0

## 10.0.1

### Patch Changes

- Updated dependencies [48748b0]
    - @dextinity/admin@10.0.1
    - @dextinity/admin-date-time@10.0.1
    - @dextinity/cms-admin@10.0.1
    - @dextinity/admin-icons@10.0.1

## 10.0.0

### Major Changes

- f843a5e: Rename `@comet/brevo-admin` to `@dextinity/brevo-admin`

    Update the dependency in `package.json` and all imports.

    **Breaking changes**
    - Resolve the configuration via `DextinityConfigProvider` instead of `CometConfigProvider`

### Patch Changes

- Updated dependencies [f843a5e]
- Updated dependencies [f843a5e]
- Updated dependencies [f843a5e]
- Updated dependencies [f843a5e]
    - @dextinity/admin-date-time@10.0.0
    - @dextinity/admin-icons@10.0.0
    - @dextinity/admin@10.0.0
    - @dextinity/cms-admin@10.0.0

## 10.0.0-beta.0

### Major Changes

- f843a5e: Rename `@comet/brevo-admin` to `@dextinity/brevo-admin`

    Update the dependency in `package.json` and all imports.

    **Breaking changes**
    - Resolve the configuration via `DextinityConfigProvider` instead of `CometConfigProvider`

### Patch Changes

- Updated dependencies [f843a5e]
- Updated dependencies [f843a5e]
- Updated dependencies [f843a5e]
- Updated dependencies [f843a5e]
- Updated dependencies [085b9ac]
- Updated dependencies [0f17fbd]
    - @dextinity/admin-date-time@10.0.0-beta.0
    - @dextinity/admin-icons@10.0.0-beta.0
    - @dextinity/admin@10.0.0-beta.0
    - @dextinity/cms-admin@10.0.0-beta.0

## 9.5.0

### Patch Changes

- @comet/admin@9.5.0
- @comet/admin-date-time@9.5.0
- @comet/admin-icons@9.5.0
- @comet/cms-admin@9.5.0

## 9.4.0

### Patch Changes

- Updated dependencies [bf1ff64]
- Updated dependencies [ca88ec6]
- Updated dependencies [ca88ec6]
- Updated dependencies [4e27111]
- Updated dependencies [71d6a95]
- Updated dependencies [085b9ac]
- Updated dependencies [0f17fbd]
    - @comet/admin@9.4.0
    - @comet/cms-admin@9.4.0
    - @comet/admin-date-time@9.4.0
    - @comet/admin-icons@9.4.0

## 9.3.0

### Patch Changes

- Updated dependencies [7b2d8db]
- Updated dependencies [924b66c]
    - @comet/admin@9.3.0
    - @comet/cms-admin@9.3.0
    - @comet/admin-date-time@9.3.0
    - @comet/admin-icons@9.3.0

## 9.2.2

### Patch Changes

- @comet/admin@9.2.2
- @comet/admin-date-time@9.2.2
- @comet/admin-icons@9.2.2
- @comet/cms-admin@9.2.2

## 9.2.1

### Patch Changes

- @comet/admin@9.2.1
- @comet/admin-date-time@9.2.1
- @comet/admin-icons@9.2.1
- @comet/cms-admin@9.2.1

## 9.2.0

### Patch Changes

- Updated dependencies [ee0bf93]
- Updated dependencies [5a05d97]
- Updated dependencies [8c866a3]
- Updated dependencies [48d06d6]
- Updated dependencies [ba56f97]
- Updated dependencies [eb0b156]
    - @comet/cms-admin@9.2.0
    - @comet/admin@9.2.0
    - @comet/admin-date-time@9.2.0
    - @comet/admin-icons@9.2.0

## 9.1.1

### Patch Changes

- Updated dependencies [097f85a]
    - @comet/cms-admin@9.1.1
    - @comet/admin@9.1.1
    - @comet/admin-date-time@9.1.1
    - @comet/admin-icons@9.1.1

## 9.1.0

### Patch Changes

- 5628cb4: Fix typo in the contact import error message ("occured" → "occurred")
- Updated dependencies [319f5b8]
    - @comet/cms-admin@9.1.0
    - @comet/admin@9.1.0
    - @comet/admin-date-time@9.1.0
    - @comet/admin-icons@9.1.0

## 9.0.1

### Patch Changes

- Updated dependencies [0c8063e]
    - @comet/cms-admin@9.0.1
    - @comet/admin@9.0.1
    - @comet/admin-date-time@9.0.1
    - @comet/admin-icons@9.0.1

## 9.0.0

### Major Changes

- 99140f8: Bump MUI X Data Grid peer dependency to v8

    See the migration guide for information on how to upgrade.

- 9cb3f95: Bump MUI X Date Pickers peer dependency to v8

    See the migration guide for information on how to upgrade.

### Minor Changes

- f066335: Add support for React 19

### Patch Changes

- 92281f1: Add `"sideEffects"` to package.json for better tree-shakability
- 51f25f1: Fix `BrevoContactForm` sending `sendDoubleOptIn` in update mutation

    `sendDoubleOptIn` is not a valid field of `BrevoContactUpdateInput` and only applies when creating a contact. The field was being included in the update payload because it was initialized in form state but not stripped out before the update mutation was called.

- Updated dependencies [4c1aeb2]
- Updated dependencies [92281f1]
- Updated dependencies [dc8f29c]
- Updated dependencies [15e771b]
- Updated dependencies [c0cee12]
- Updated dependencies [d7b77af]
- Updated dependencies [7fbe2a7]
- Updated dependencies [d7b77af]
- Updated dependencies [1475f4a]
- Updated dependencies [3fda20b]
- Updated dependencies [3cbf0ff]
- Updated dependencies [8a93124]
- Updated dependencies [1a83c01]
- Updated dependencies [15e771b]
- Updated dependencies [8c2fdde]
- Updated dependencies [f066335]
- Updated dependencies [ee24125]
- Updated dependencies [b4ba869]
- Updated dependencies [0e9189b]
- Updated dependencies [c6703db]
- Updated dependencies [8cb0844]
- Updated dependencies [127a492]
- Updated dependencies [c6703db]
- Updated dependencies [fa5c7a4]
- Updated dependencies [5d006c1]
- Updated dependencies [31d9296]
- Updated dependencies [57678d0]
- Updated dependencies [fdabaf1]
- Updated dependencies [c7f80e9]
- Updated dependencies [8e40458]
- Updated dependencies [ae85ba9]
- Updated dependencies [25f7342]
- Updated dependencies [71dce06]
- Updated dependencies [5f1566a]
- Updated dependencies [99140f8]
- Updated dependencies [b459ec7]
- Updated dependencies [cabba53]
- Updated dependencies [790e8d0]
- Updated dependencies [8e3a074]
- Updated dependencies [3fda20b]
- Updated dependencies [f29b2d7]
- Updated dependencies [fd5c36f]
- Updated dependencies [3c81ff0]
- Updated dependencies [5e87236]
- Updated dependencies [631540c]
- Updated dependencies [7ab96c2]
- Updated dependencies [85b09a2]
- Updated dependencies [171c335]
- Updated dependencies [4729b3f]
- Updated dependencies [8ad9dd8]
- Updated dependencies [bc57b4a]
- Updated dependencies [2fe9d4b]
- Updated dependencies [460cbfb]
- Updated dependencies [9cb3f95]
- Updated dependencies [ab5e547]
    - @comet/cms-admin@9.0.0
    - @comet/admin@9.0.0
    - @comet/admin-date-time@9.0.0
    - @comet/admin-icons@9.0.0

## 9.0.0-beta.6

### Patch Changes

- 51f25f1: Fix `BrevoContactForm` sending `sendDoubleOptIn` in update mutation

    `sendDoubleOptIn` is not a valid field of `BrevoContactUpdateInput` and only applies when creating a contact. The field was being included in the update payload because it was initialized in form state but not stripped out before the update mutation was called.

- Updated dependencies [4c1aeb2]
- Updated dependencies [15e771b]
- Updated dependencies [7fbe2a7]
- Updated dependencies [1a83c01]
- Updated dependencies [15e771b]
- Updated dependencies [b4ba869]
- Updated dependencies [0e9189b]
- Updated dependencies [57678d0]
- Updated dependencies [c7f80e9]
- Updated dependencies [b459ec7]
- Updated dependencies [5e87236]
- Updated dependencies [7ab96c2]
    - @comet/cms-admin@9.0.0-beta.6
    - @comet/admin@9.0.0-beta.6
    - @comet/admin-date-time@9.0.0-beta.6
    - @comet/admin-icons@9.0.0-beta.6

## 9.0.0-beta.5

### Patch Changes

- Updated dependencies [c0cee12]
- Updated dependencies [3cbf0ff]
- Updated dependencies [8cb0844]
- Updated dependencies [5d006c1]
- Updated dependencies [fdabaf1]
- Updated dependencies [8ad9dd8]
    - @comet/cms-admin@9.0.0-beta.5
    - @comet/admin@9.0.0-beta.5
    - @comet/admin-date-time@9.0.0-beta.5
    - @comet/admin-icons@9.0.0-beta.5

## 9.0.0-beta.4

### Patch Changes

- Updated dependencies [d7b77af]
- Updated dependencies [d7b77af]
- Updated dependencies [c6703db]
- Updated dependencies [127a492]
- Updated dependencies [c6703db]
- Updated dependencies [fa5c7a4]
- Updated dependencies [31d9296]
- Updated dependencies [8e40458]
- Updated dependencies [ae85ba9]
- Updated dependencies [2fe9d4b]
- Updated dependencies [460cbfb]
- Updated dependencies [ab5e547]
    - @comet/admin@9.0.0-beta.4
    - @comet/cms-admin@9.0.0-beta.4
    - @comet/admin-date-time@9.0.0-beta.4
    - @comet/admin-icons@9.0.0-beta.4

## 9.0.0-beta.3

### Patch Changes

- Updated dependencies [dc8f29c]
- Updated dependencies [1475f4a]
- Updated dependencies [8a93124]
- Updated dependencies [71dce06]
- Updated dependencies [cabba53]
- Updated dependencies [f29b2d7]
- Updated dependencies [3c81ff0]
- Updated dependencies [4729b3f]
    - @comet/cms-admin@9.0.0-beta.3
    - @comet/admin@9.0.0-beta.3
    - @comet/admin-date-time@9.0.0-beta.3
    - @comet/admin-icons@9.0.0-beta.3

## 9.0.0-beta.2

### Major Changes

- 99140f8: Bump MUI X Data Grid peer dependency to v8

    See the migration guide for information on how to upgrade.

- 9cb3f95: Bump MUI X Date Pickers peer dependency to v8

    See the migration guide for information on how to upgrade.

### Patch Changes

- 92281f1: Add `"sideEffects"` to package.json for better tree-shakability
- Updated dependencies [92281f1]
- Updated dependencies [25f7342]
- Updated dependencies [99140f8]
- Updated dependencies [9cb3f95]
    - @comet/admin@9.0.0-beta.2
    - @comet/admin-date-time@9.0.0-beta.2
    - @comet/admin-icons@9.0.0-beta.2
    - @comet/cms-admin@9.0.0-beta.2

## 9.0.0-beta.1

### Patch Changes

- Updated dependencies [8c2fdde]
- Updated dependencies [8e3a074]
- Updated dependencies [85b09a2]
- Updated dependencies [171c335]
    - @comet/cms-admin@9.0.0-beta.1
    - @comet/admin@9.0.0-beta.1
    - @comet/admin-date-time@9.0.0-beta.1
    - @comet/admin-icons@9.0.0-beta.1

## 9.0.0-beta.0

### Minor Changes

- f066335: Add support for React 19

### Patch Changes

- Updated dependencies [3fda20b]
- Updated dependencies [f066335]
- Updated dependencies [ee24125]
- Updated dependencies [5f1566a]
- Updated dependencies [790e8d0]
- Updated dependencies [3fda20b]
- Updated dependencies [fd5c36f]
- Updated dependencies [631540c]
    - @comet/admin-date-time@9.0.0-beta.0
    - @comet/admin-icons@9.0.0-beta.0
    - @comet/admin@9.0.0-beta.0
    - @comet/cms-admin@9.0.0-beta.0

## 8.20.0

### Patch Changes

- Updated dependencies [ed00704]
- Updated dependencies [412ed19]
- Updated dependencies [caceff8]
    - @comet/cms-admin@8.20.0
    - @comet/admin@8.20.0
    - @comet/admin-icons@8.20.0
    - @comet/admin-date-time@8.20.0

## 8.19.0

### Patch Changes

- Updated dependencies [fff2cc2]
- Updated dependencies [fff2cc2]
    - @comet/admin@8.19.0
    - @comet/cms-admin@8.19.0
    - @comet/admin-date-time@8.19.0
    - @comet/admin-icons@8.19.0

## 8.18.0

### Patch Changes

- Updated dependencies [64b70bc]
- Updated dependencies [ed029fb]
- Updated dependencies [0ce431c]
- Updated dependencies [d344f53]
    - @comet/cms-admin@8.18.0
    - @comet/admin@8.18.0
    - @comet/admin-date-time@8.18.0
    - @comet/admin-icons@8.18.0

## 8.17.1

### Patch Changes

- Updated dependencies [91e9a8f]
    - @comet/admin-icons@8.17.1
    - @comet/admin@8.17.1
    - @comet/admin-date-time@8.17.1
    - @comet/cms-admin@8.17.1

## 8.17.0

### Patch Changes

- Updated dependencies [45163f1]
    - @comet/admin@8.17.0
    - @comet/admin-date-time@8.17.0
    - @comet/cms-admin@8.17.0
    - @comet/admin-icons@8.17.0

## 8.16.0

### Patch Changes

- Updated dependencies [472b496]
    - @comet/admin@8.16.0
    - @comet/admin-date-time@8.16.0
    - @comet/cms-admin@8.16.0
    - @comet/admin-icons@8.16.0

## 8.15.0

### Patch Changes

- Updated dependencies [cc96333]
- Updated dependencies [180d1e3]
- Updated dependencies [f7b9de9]
- Updated dependencies [39a9bb0]
- Updated dependencies [5b52998]
- Updated dependencies [2bbb9c1]
- Updated dependencies [0c2435a]
- Updated dependencies [9333e9c]
    - @comet/admin@8.15.0
    - @comet/cms-admin@8.15.0
    - @comet/admin-date-time@8.15.0
    - @comet/admin-icons@8.15.0

## 8.14.0

### Patch Changes

- Updated dependencies [f31b52e]
- Updated dependencies [5075f7a]
- Updated dependencies [d0a7c96]
    - @comet/admin@8.14.0
    - @comet/cms-admin@8.14.0
    - @comet/admin-date-time@8.14.0
    - @comet/admin-icons@8.14.0

## 8.13.0

### Patch Changes

- Updated dependencies [60ecc0a]
- Updated dependencies [6b0b088]
- Updated dependencies [dbf8774]
- Updated dependencies [5cfa88d]
    - @comet/cms-admin@8.13.0
    - @comet/admin@8.13.0
    - @comet/admin-date-time@8.13.0
    - @comet/admin-icons@8.13.0

## 8.12.0

### Minor Changes

- 297ceeb: Make this package compatible with [COMET v8](https://docs.comet-dxp.com/docs/migration-guide/migration-from-v7-to-v8)

    Now requires
    - `@comet/*` >= `8.0.0`
    - `@mui/*` >= `7.0.0`

- 297ceeb: Prefix all entities and API requests with `brevo` to prevent naming issues in projects.

    Update the entity name in the `additionalPageTreeNodeFieldsFragment` GraphQL fragment from `TargetGroup` to `BrevoTargetGroup` in the `targetGroupFormConfig`.

    ```
    export const additionalPageTreeNodeFieldsFragment = {
        fragment: gql`
            fragment TargetGroupFilters on BrevoTargetGroup {
                filters {
                    SALUTATION
                    BRANCH
                }
            }
       `,
        name: "TargetGroupFilters",
    };
    ```

### Patch Changes

- Updated dependencies [12466e4]
- Updated dependencies [02c25c1]
    - @comet/admin@8.12.0
    - @comet/cms-admin@8.12.0
    - @comet/admin-date-time@8.12.0
    - @comet/admin-icons@8.12.0

## 3.1.4

### Patch Changes

- 9126afd: Resolve Issues with Brevo Config Page Permissions
    - Address a bug that required the brevo-newsletter-config permission to send email campaigns from the admin interface.
    - Improve error handling by enhancing the styling and incorporating a MUI Alert component to clearly display messages when the configuration is missing.

- cf4405c: Improve error handling for adding contacts:
    - Display specific error messages when attempting to create a contact that already exists or is blacklisted.
    - Provide error logs when importing blacklisted contacts via CSV import.

## 3.1.3

### Patch Changes

- 228907b: Set the peer dependency to the major version of Comet, allowing the project to specify the desired minor version as needed.

## 3.1.2

### Patch Changes

- 7aadab3: Fix block preview being too small on view page of already sent campaings

## 3.1.1

### Patch Changes

- 1ba6c4d: Ensure contacts are properly assigned to target groups during CSV import process

## 3.1.0

### Minor Changes

- 5ff4e5a: Add optional feature for importing contacts without sending a double opt-in email

    Enable creating contacts manually or using the import in admin without sending a double opt-in mail by setting a new environment variable:

    ```diff
    +   @IsBoolean()
    +   @IsUndefinable()
    +   @Transform(({ value }) => value === "true")
    +   ALLOW_ADDING_CONTACTS_WITHOUT_DOI?: boolean;
    ```

    Add `contactsWithoutDoi` to your`AppModule`:

    ```diff
             BrevoModule.register({
               brevo: {
                     //...
                   BlacklistedContacts
                  }
    +           contactsWithoutDoi: {
    +               allowAddingContactsWithoutDoi: config.contactsWithoutDoi.allowAddingContactsWithoutDoi,
    +               emailHashKey: config.contactsWithoutDoi.emailHashKey,
                        },
               //...
             });
    ```

    Add `allowAddingContactsWithoutDoi` to the `config.ts` in the api:

    ```diff
        //...
        ecgRtrList: {
                apiKey: envVars.ECG_RTR_LIST_API_KEY,
            },
    +    contactsWithoutDoi: {
    +       allowAddingContactsWithoutDoi: envVars.ALLOW_ADDING_CONTACTS_WITHOUT_DOI,
            },
        //...
    ```

    Add it to the `config.ts` in the admin:

    ```diff
            //...
                return {
                        ...cometConfig,
                apiUrl: environmentVariables.API_URL,
                adminUrl: environmentVariables.ADMIN_URL,
                sitesConfig: JSON.parse(environmentVariables.SITES_CONFIG) as SitesConfig,
                buildDate: environmentVariables.BUILD_DATE,
                buildNumber: environmentVariables.BUILD_NUMBER,
                commitSha: environmentVariables.COMMIT_SHA,
                campaignUrl: environmentVariables.CAMPAIGN_URL,
    +           allowAddingContactsWithoutDoi: environmentVariables.ALLOW_ADDING_CONTACTS_WITHOUT_DOI === "true",
                      }
    ```

    Add `allowAddingContactsWithoutDoi` to the `BrevoConfigProvider` in your `App.tsx`:

    ```diff
        //...
               <BrevoConfigProvider
                     value={{
                            scopeParts: ["domain", "language"],
                            apiUrl: config.apiUrl,
                            resolvePreviewUrlForScope: (scope: ContentScope) => {
                                return `${config.campaignUrl}/block-preview/${scope.domain}/${scope.language}`;
                                },
    +                       allowAddingContactsWithoutDoi: config.allowAddingContactsWithoutDoi,
                                }}
                >
    ```

- 45a5285: Added logging for contacts created without sending a double opt-in confirmation

    When a user adds a contact and skips sending the double opt-in email, the action is logged.

    If adding contacts without sending a double opt-in email is allowed, use `createBrevoEmailImportLogEntity` for creating `brevo-email-import-log` entity. Pass `Scope` and add it to the `AppModule`:

    ```diff
              BrevoModule.register({
                brevo: {
                      //...
    +           BrevoEmailImportLog
                       }
                    //...
                  });
    ```

### Patch Changes

- fc3bc63: Fix scope parameter handling in `doubleOptInTemplates` query

    Previously, the `scope` parameter in the `doubleOptInTemplates` query was not properly handled, causing it to always resolve to `undefined`. This update:
    - Adds proper scope parameter handling in the API
    - Implements scope parameter passing from the admin interface
    - Ensures correct template filtering based on scope

## 3.0.3

### Patch Changes

- 1b9cf61: Deprecate `scopeParts` in `createBrevoTestContactsPage` and use scopeParts from the BrevoConfig instead

    Instead, the `scopeParts` from the BrevoConfig will be used. This is in line with the other Page factories.

## 3.0.2

## 3.0.1

### Patch Changes

- c15195c: Improve send manager UX by positioning the TargetGroup field at the top and adding an info icon to all other fields, indicating that the TargetGroup must be selected and saved first.
- 5059c86: Fix scope in brevoTestContactsSelectQuery

## 3.0.0

### Major Changes

- adb69fd: Refactor brevo contact import to upload files to public uploads temporarily

    The files for the brevo contact import now get temporarily stored in the public uploads until the import is concluded.
    This change prepares for future imports to be handled in a separate job, allowing more than 100 contacts to be imported without exhausting api resources or blocking the event loop.

    It is now necessary to import the `PublicUploadsModule` in the project's `AppModule` and configure it to accept csv files.

    ```ts
            PublicUploadModule.register({
                acceptedMimeTypes: ["text/csv"],
                maxFileSize: config.publicUploads.maxFileSize,
                directory: `${config.blob.storageDirectoryPrefix}-public-uploads`,
            }),
    ```

- d5319bc: Add `mail-rendering` package for providing reuseable components for rendering emails

    Add new `NewsletterImageBlock`

- 4fb6b8f: A required brevo config page must now be generated with `createBrevoConfigPage`.
  All necessary brevo configuration (for each scope) must be configured within this page for emails campaigns to be sent.

    ```diff
    + const BrevoConfigPage = createBrevoConfigPage({
    +        scopeParts: ["domain", "language"],
    + });
    ```

    Env vars containing the brevo sender information can be removed.

    ```diff
    - BREVO_SENDER_NAME=senderName
    - BREVO_SENDER_EMAIL=senderEmail
    ```

- aa75e4c: Define `scopeParts` in `BrevoConfig`

    Previously the `scopeParts` were passed to the functions:
    - createBrevoContactsPage
    - createTargetGroupsPage
    - createEmailCampaignsPage
    - createBrevoConfigPage

    Now they are defined once in the `BrevoConfig`:

    ```tsx
    <BrevoConfigProvider
        value={{
            scopeParts: ["domain", "language"],
            ...otherProps,
        }}
    >
        {children}
    </BrevoConfigProvider>
    ```

### Minor Changes

- e931996: Add field for `doubleOptInTemplateId` to `BrevoConfigPage`

    The environment variable BREVO_DOUBLE_OPT_IN_TEMPLATE_ID can be removed, as it is now available as a maintainable variable in the admin interface.

- 7215ec1: Add `folderId` to `BrevoConfig` to allow overwriting the default folderId `1`
- cc4bd07: Add a brevo configuration field for `allowedRedirectionUrl`
  Env vars containing this information can be removed and must be removed from the brevo module configuration.

    ```diff
    BrevoModule.register({
        brevo: {
    -       allowedRedirectionUrl: config.brevo.allowedRedirectionUrl,
            //...
        },
        //..
    })
    ```

- ea503b9: Add a brevo configuration field for `unsubscriptionPageId`

### Patch Changes

- a605a42: Remove the `totalContactsBlocked` field from the `TargetGroup` type, because it is not delivered in the list request in Brevo anymore.

## 2.2.0

### Minor Changes

- f07d79a: Adds `createBrevoTestContactsPage` for creating a test contacts page, that is indepent from the main list.

    Remove `email` and `redirectionUrl` from `brevoContactsPageAttributesConfig`

- d32e9e8: Replace the `TextField` with a `FinalFormSelect` component in the `TestEmailCampaignForm`, allowing users to choose contacts directly from the `TestContactList`
- ada83cf: Add filter for `sendingState` in `EmailCampaignsGrid`

## 2.1.6

### Patch Changes

- be6d19b: Remove the `totalContactsBlocked` field from the `TargetGroup` type, because it is not delivered in the list request in Brevo anymore.

## 2.1.5

## 2.1.4

## 2.1.3

## 2.1.2

### Patch Changes

- f675cd0: CSV Import Validation Improvements and Bug Fix

    Add better validation for csv imports.

    Add better feedback after a csv import when something goes wrong. User can download a file with failing rows.

    Fix a bug when importing via csv in a targetgroup. The contact was only added to the manually assigned contacts and not to the actual target group.

## 2.1.1

## 2.1.0

## 2.0.2

## 2.0.1

## 2.0.0

### Major Changes

- e5dbbfa: Add `resolvePreviewUrlForScope` in `BrevoConfigProvider` to be able to provide internationalization for the preview. The previous `previewUrl` option has been removed and must be defined via the `resolvePreviewUrlForScope`.

    **The project can then call different urls based on the scope like that:**

    ```typescript
        resolvePreviewUrlForScope: (scope: ContentScope) => {
            return `${config.campaignUrl}/preview/${scope.domain}/${scope.language}`;
        },
    ```

- 166ac36: Make this package compatible with [COMET v6](https://docs.comet-dxp.com/docs/migration/migration-from-v5-to-v6)

    **Breaking Changes**:
    - Now requires >= v6.0.0 for `@comet` packages

- aae0de4: Add `BrevoConfigProvider`

    You must add the new `BrevoConfigProvider` in you `App.tsx`. The config requires passing the `apiUrl`:

    ```tsx
    <BrevoConfigProvider value={{ apiUrl: config.apiUrl }}>{/* ... */}</BrevoConfigProvider>
    ```

    The `apiUrl` is used by the CSV contact import to upload files to the API.

- b254b38: Removes the brevo config page, `createBrevoConfigPage` is no longer available.

    ```diff
    -    const BrevoConfigPage = createBrevoConfigPage({
    -        scopeParts: ["domain", "language"],
    -    });
    ```

    Brevo config now must be set in the api brevo module initialization and can be adjusted depending on the scope.
    Scope argument was added to resolver and service functions to ensure the correct config is used for passed scope.

    ```diff
        BrevoModule.register({
            brevo: {
    +           resolveConfig: (scope: EmailCampaignContentScope) => {
    +               if (scope.domain === "main") {
    +                   return {
    +                       apiKey: config.brevo.apiKey,
    +                       doubleOptInTemplateId: config.brevo.doubleOptInTemplateId,
    +                       sender: { name: config.brevo.sender.name, email: config.brevo.sender.email },
    +                   };
    +               } else {
    +                   return {
    +                       apiKey: config.brevo.otherApiKey,
    +                       doubleOptInTemplateId: config.brevo.otherDoubleOptInTemplateId,
    +                       sender: { name: config.brevo.otherSender.name, email: config.brevo.otherSender.email },
    +                   };
    +               }
    +           },
                // ...
            },
        })
    ```

- 44fcc6c: A required brevo config page must now be generated with `createBrevoConfigPage`.
  All necessary brevo configuration (for each scope) must be configured within this page for emails campaigns to be sent.

    ```diff
    + const BrevoConfigPage = createBrevoConfigPage({
    +        scopeParts: ["domain", "language"],
    + });
    ```

    Env vars containing the brevo sender information can be removed.

    ```diff
    - BREVO_SENDER_NAME=senderName
    - BREVO_SENDER_EMAIL=senderEmail
    ```

### Minor Changes

- e774ecb: Allow manually assigning contacts to a target group

    This is in addition to the existing automatic assignment via filters.

- 34beaac: All assigned contacts are now displayed in a datagrid on the target group edit admin page.
- 274cc77: Add a download button in the target group grid to download a list of contacts as csv file.

    It is possible to configure additional contact attributes for the export in the `createTargetGroupsPage`.

    ```diff
    createTargetGroupsPage({
        // ....
    +   exportTargetGroupOptions: {
    +       additionalAttributesFragment: brevoContactConfig.additionalAttributesFragment,
    +       exportFields: brevoContactConfig.exportFields,
    +   },
    });
    ```

- a7b82e7: Add `scope` in `previewState` for the `EmailCampaignView`

    This can be useful for example when applications have different styling depending on the scope.

- be70f36: Fix `TargetGroupForms` if no additional form fields are defined.
- aae0de4: Add functionality to import Brevo contacts from CSV files

    You can import CSV files via the Admin interface or via CLI command.

    **Note:** For the import to work, you must provide a `redirectUrlForImport` to the `BrevoModule` in the API and an `apiUrl` to the `BrevoConfigProvider` in the admin. See the respective changelog entries for more information.

    CLI command:

    ```bash
    npm run --prefix api console import-brevo-contacts -- -p <path-to-csv-file> -s '<scope-json>' [--targetGroupIds <ids...>]

    // Example:
    npm run --prefix api console import-brevo-contacts -- -p test_contacts_import.csv -s '{"domain": "main", "language":"de"}' --targetGroupIds 2618c982-fdf8-4cab-9811-a21d3272c62c,c5197539-2529-48a7-9bd1-764e9620cbd2
    ```

- f7c0fdd: Allow sending a campaign to multiple target groups
- 539b321: Allow react-intl v5 and v6 as peerDependency
- 42746b1: Add an edit page for brevo contacts
  It is possible to configure additional form fields for this page in the `createBrevoContactsPage`.

    ```diff
        createBrevoContactsPage({
             //...
    +        additionalFormFields: brevoContactConfig.additionalFormFields,
    +        input2State: brevoContactConfig.input2State,
        });
    ```

### Patch Changes

- 5b763f3: Fix scheduledAt date validation error shown when scheduleAt date is in the past when email campaign is already sending or in sent state
  Now routing back to the email campaign grid after sending email campaign now
