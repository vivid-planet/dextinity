import styles from "./SideNavHeader.stories.module.scss";

const customerName = "Alpine Dairy";
const partnerName = "Northwind Studio";

/**
 * A customer's logo for the stories, in the text color so that it shows in every color scheme.
 */
export function StoryCustomerLogo() {
    return (
        <span className={styles.customerLogo}>
            <svg viewBox="0 0 40 26" aria-hidden className={styles.customerMark}>
                <path d="M0 26 13 8l6 8 6-6 15 16z" fill="currentColor" />
                <circle cx="29" cy="4" r="3.5" fill="currentColor" />
            </svg>
            {customerName}
        </span>
    );
}

/**
 * A partner agency's logo for the stories.
 */
export function StoryPartnerLogo() {
    return (
        <span className={styles.partnerLogo}>
            <svg viewBox="0 0 16 16" aria-hidden className={styles.partnerMark}>
                <rect width="7" height="7" rx="2" fill="#e8743b" />
                <rect x="9" width="7" height="7" rx="3.5" fill="#f0a35e" />
                <rect y="9" width="7" height="7" rx="3.5" fill="#f0a35e" />
                <rect x="9" y="9" width="7" height="7" rx="2" fill="#e8743b" />
            </svg>
            {partnerName}
        </span>
    );
}
