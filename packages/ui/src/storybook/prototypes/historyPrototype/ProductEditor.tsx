import { useEffect, useState } from "react";

import { Button } from "../../../components/button/Button";
import { ConfirmDialog } from "../../../components/confirmDialog/ConfirmDialog";
import { EditLayout } from "../../../components/editLayout/EditLayout";
import { Field } from "../../../components/field/Field";
import { Icon } from "../../../components/icon/Icon";
import { Input } from "../../../components/input/Input";
import { KeyValueList } from "../../../components/keyValueList/KeyValueList";
import { NumberInput } from "../../../components/numberInput/NumberInput";
import { PageHeader } from "../../../components/pageHeader/PageHeader";
import { Panel } from "../../../components/panel/Panel";
import { SaveState } from "../../../components/saveState/SaveState";
import { Section } from "../../../components/section/Section";
import { Select } from "../../../components/select/Select";
import { Stack } from "../../../components/stack/Stack";
import { StatusIndicator } from "../../../components/statusIndicator/StatusIndicator";
import { Textarea } from "../../../components/textarea/Textarea";
import { PageTypeShell } from "../../pageTypes/PageTypeShell";
import { usePrototypeNavigation } from "../../pageTypes/prototypeNavigation";
import { compareProducts, formatDay, formatTime } from "./changeHistory";
import { useHistory } from "./HistoryContext";
import { categories, isProductStatus, manufacturers, type Product, productStatuses } from "./historyData";
import { HistoryDialog } from "./HistoryDialog";
import styles from "./historyPrototype.module.scss";

function toOptions(values: readonly string[]) {
    return values.map((value) => ({ value, label: value }));
}

type RequiredField = "name" | "sku" | "price" | "stock";

const requiredErrors: Record<RequiredField, string> = {
    name: "Enter a name.",
    sku: "Enter an SKU.",
    price: "Enter a price.",
    stock: "Enter the stock.",
};

/** The form of a product; its history opens on top, from the menu or from the last change. Leaving with unpublished changes asks first. */
export function ProductEditor({ product }: { product: Product }) {
    const { entries, publish } = useHistory();
    const [draft, setDraft] = useState(product);
    const [historyOpen, setHistoryOpen] = useState(false);
    const [showsErrors, setShowsErrors] = useState(false);
    const [leave, setLeave] = useState<(() => void) | null>(null);
    const setLeaveGuard = usePrototypeNavigation()?.setLeaveGuard;
    const isChanged = compareProducts(product, draft).length > 0;
    const lastChange = entries.find((entry) => entry.itemId === product.id);
    const status = productStatuses[product.status];

    function change(values: Partial<Product>) {
        setDraft((current) => ({ ...current, ...values }));
    }

    function isEmpty(field: RequiredField) {
        const value = draft[field];
        return value == null || (typeof value === "string" && value.trim() === "");
    }

    function getFieldError(field: RequiredField) {
        return showsErrors && isEmpty(field) ? { state: "error" as const, validationMessage: requiredErrors[field] } : undefined;
    }

    function publishDraft() {
        const isValid = !isEmpty("name") && !isEmpty("sku") && !isEmpty("price") && !isEmpty("stock");
        setShowsErrors(!isValid);
        if (isValid) {
            publish(draft);
        }
        return isValid;
    }

    useEffect(() => {
        setLeaveGuard?.(isChanged ? (leavePage) => setLeave(() => leavePage) : null);
        return () => setLeaveGuard?.(null);
    }, [isChanged, setLeaveGuard]);

    return (
        <PageTypeShell currentId="products">
            <EditLayout
                header={
                    <PageHeader
                        variant="compact"
                        back={{ label: "Back to the products", href: "#products" }}
                        eyebrow={`Product · ${product.sku}`}
                        title={product.name}
                        status={<StatusIndicator status={status.indicator}>{status.label}</StatusIndicator>}
                        actionStatus={
                            <SaveState
                                state={isChanged ? "dirty" : "saved"}
                                labels={{ saved: "No unpublished changes", dirty: "Unpublished changes" }}
                            />
                        }
                        secondaryActions={[
                            { label: "History", icon: <Icon name="history" />, onClick: () => setHistoryOpen(true) },
                            {
                                label: "Discard changes",
                                icon: <Icon name="undo" />,
                                disabled: !isChanged,
                                onClick: () => {
                                    setDraft(product);
                                    setShowsErrors(false);
                                },
                            },
                            { label: "Delete product …", icon: <Icon name="trash" />, color: "error", separatorBefore: true },
                        ]}
                        primaryAction={{
                            label: "Publish",
                            icon: <Icon name="cloud-upload" />,
                            disabled: !isChanged,
                            onClick: publishDraft,
                        }}
                    />
                }
                asideLabel="Last change"
                aside={
                    lastChange != null && (
                        <Panel title="Last change">
                            <KeyValueList
                                items={[
                                    { key: "When", value: `${formatDay(lastChange.at)}, ${formatTime(lastChange.at)}` },
                                    { key: "By", value: lastChange.people.join(", ") },
                                    {
                                        key: "What",
                                        value:
                                            lastChange.type === "changed"
                                                ? lastChange.fields.map(({ field }) => field).join(", ")
                                                : `${lastChange.variant != null ? "Variant" : "Product"} ${lastChange.type}`,
                                    },
                                ]}
                            />
                            <Button
                                className={styles.showHistory}
                                variant="outlined"
                                color="secondary"
                                size="small"
                                startIcon={<Icon name="history" />}
                                onClick={() => setHistoryOpen(true)}
                            >
                                Show history
                            </Button>
                        </Panel>
                    )
                }
            >
                <Panel>
                    <Stack gap="section">
                        <Section title="General" gap="fields">
                            <Field label="Name" required {...getFieldError("name")}>
                                <Input name="name" value={draft.name} onChange={(event) => change({ name: event.target.value })} />
                            </Field>
                            <div className={styles.formRow}>
                                <Field label="SKU" required {...getFieldError("sku")}>
                                    <Input name="sku" value={draft.sku} onChange={(event) => change({ sku: event.target.value })} />
                                </Field>
                                <Field label="Manufacturer">
                                    <Select
                                        name="manufacturer"
                                        value={draft.manufacturer}
                                        onChange={(manufacturer) => manufacturer != null && change({ manufacturer })}
                                        options={toOptions(manufacturers)}
                                    />
                                </Field>
                                <Field label="Category" required>
                                    <Select
                                        name="category"
                                        value={draft.category}
                                        onChange={(category) => category != null && change({ category })}
                                        options={toOptions(categories)}
                                    />
                                </Field>
                            </div>
                        </Section>
                        <Section title="Sales" gap="fields">
                            <div className={styles.formRow}>
                                <Field label="Status" required>
                                    <Select
                                        name="status"
                                        value={draft.status}
                                        onChange={(value) => {
                                            if (value != null && isProductStatus(value)) {
                                                change({ status: value });
                                            }
                                        }}
                                        options={Object.entries(productStatuses).map(([value, { label }]) => ({ value, label }))}
                                    />
                                </Field>
                                <Field label="Price (net)" required suffix="EUR" {...getFieldError("price")}>
                                    <NumberInput
                                        name="price"
                                        value={draft.price}
                                        onChange={(price) => change({ price })}
                                        min={0}
                                        decimals={2}
                                        locale="en"
                                    />
                                </Field>
                                <Field label="Stock" required suffix="units" {...getFieldError("stock")}>
                                    <NumberInput name="stock" value={draft.stock} onChange={(stock) => change({ stock })} min={0} locale="en" />
                                </Field>
                            </div>
                        </Section>
                        <Section title="Details" gap="fields">
                            <Field label="Description">
                                <Textarea
                                    name="description"
                                    rows={4}
                                    value={draft.description}
                                    onChange={(event) => change({ description: event.target.value })}
                                />
                            </Field>
                        </Section>
                    </Stack>
                </Panel>
            </EditLayout>
            <HistoryDialog itemId={product.id} open={historyOpen} onOpenChange={setHistoryOpen} />
            <ConfirmDialog
                open={leave != null}
                onOpenChange={(open) => {
                    if (!open) {
                        setLeave(null);
                    }
                }}
                title="Unpublished changes"
                description="Without publishing, the changes to this product are lost."
                confirmLabel="Publish and continue"
                onConfirm={() => {
                    if (publishDraft()) {
                        leave?.();
                    }
                    setLeave(null);
                }}
                secondaryLabel="Discard"
                onSecondary={() => {
                    leave?.();
                    setLeave(null);
                }}
            />
        </PageTypeShell>
    );
}
