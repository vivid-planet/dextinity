import type { PropsWithData } from "@dextinity/site-nextjs";
import type { DamImageBlockData } from "@src/blocks.generated";

import { DamImageBlock } from "../DamImageBlock";
import styles from "./ImageCellBlock.module.scss";

export const ImageCellBlock = ({ data }: PropsWithData<DamImageBlockData>) => (
    <div className={styles.root}>
        <DamImageBlock data={data} aspectRatio="4x3" sizes="160px" />
    </div>
);
