/**
 * Date utility functions for the mobile app
 */

/**
 * Format a date string to a premium format with ordinal suffix
 * @param dateString - ISO date string (YYYY-MM-DD)
 * @returns Formatted date like "14th Feb 25" or "TBA"
 */
export function formatPremiumDate(dateString: string | null | undefined): string {
    if (!dateString) return "TBA"

    try {
        const date = new Date(dateString)
        const day = date.getDate()
        const month = date.toLocaleDateString('en-US', { month: 'short' })
        const year = date.getFullYear().toString().slice(-2)

        // Add ordinal suffix
        const j = day % 10, k = day % 100;
        let suffix = "th";
        if (j === 1 && k !== 11) suffix = "st";
        if (j === 2 && k !== 12) suffix = "nd";
        if (j === 3 && k !== 13) suffix = "rd";

        return `${day}${suffix} ${month} ${year}`
    } catch {
        return "TBA"
    }
}
