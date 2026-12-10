"use client";

import { type PropsWithData, withPreview } from "@dextinity/site-nextjs";
import type { PriceCellBlockData } from "@src/blocks.generated";
import { useSiteConfig } from "@src/util/SiteConfigProvider";
import { FormattedNumber } from "react-intl";

const missingAmount = "–";

export const PriceCellBlock = withPreview(
    ({ data: { amount } }: PropsWithData<PriceCellBlockData>) => {
        const { currency } = useSiteConfig();

        return <span>{amount != null ? <FormattedNumber value={amount} style="currency" currency={currency} /> : missingAmount}</span>;
    },
    { label: "Price" },
);
