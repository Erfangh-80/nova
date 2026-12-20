/**
 * Formats the backend's decimal-string price without converting it to Number.
 * Product prices can contain up to 12 integer digits and two decimal places,
 * so a floating-point conversion could silently lose precision.
 */
export function formatPrice(price: string): string {
    const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(price);

    if (!match) {
        return price;
    }

    const whole = BigInt(match[1]!).toLocaleString("fa-IR");
    const fraction = match[2];

    if (!fraction) {
        return whole;
    }

    const localizedFraction = fraction.replace(/[0-9]/g, (digit) =>
        String.fromCharCode(digit.charCodeAt(0) + 1728),
    );

    return `${whole}٫${localizedFraction}`;
}
