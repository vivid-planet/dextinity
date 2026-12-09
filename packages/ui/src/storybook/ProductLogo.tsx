import styles from "./ProductLogo.module.scss";
import {
    dextinityAiHubLogo,
    dextinityAiHubLogoNegative,
    dextinityAiHubSign,
    dextinityLogo,
    dextinityLogoNegative,
    dextinitySign,
} from "./productLogos";

/**
 * The Dextinity logo for shell stories, switching to the negative version in dark color schemes.
 */
export function ProductLogo() {
    return (
        <span className={styles.root}>
            <img src={dextinityLogo} alt="Dextinity" className={styles.positive} />
            <img src={dextinityLogoNegative} alt="Dextinity" className={styles.negative} />
        </span>
    );
}

/**
 * The Dextinity sign for the collapsed navigation in shell stories.
 */
export function ProductSign() {
    return <img src={dextinitySign} alt="Dextinity" className={styles.sign} />;
}

/**
 * The Dextinity AI Hub logo for shell stories, switching to the negative version in dark color schemes.
 */
export function AiHubLogo() {
    return (
        <span className={styles.root}>
            <img src={dextinityAiHubLogo} alt="Dextinity AI Hub" className={styles.positive} />
            <img src={dextinityAiHubLogoNegative} alt="Dextinity AI Hub" className={styles.negative} />
        </span>
    );
}

/**
 * The Dextinity AI Hub sign for the collapsed navigation in shell stories.
 */
export function AiHubSign() {
    return <img src={dextinityAiHubSign} alt="Dextinity AI Hub" className={styles.sign} />;
}
