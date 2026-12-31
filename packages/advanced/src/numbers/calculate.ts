/**
 * Works out what somebody types into a field for a number: "1200 * 1.2". Only + - * / and numbers; there is no `eval`.
 * × ÷ and − are the same as * / and -.
 */

const OPERATORS: Record<string, string> = { "×": "*", "÷": "/", "−": "-" };
const NUMBER = /^(?:\d[\d.,]*|[.,]\d+)(?:e[+-]?\d+)?/i;

/** The result, or `undefined`, when it isn't finished or can't be read. */
export function calculate(text: string): number | undefined {
    let rest = text.replace(/\s/g, "").replace(/[×÷−]/g, (sign) => OPERATORS[sign]!);
    let steps = 0;

    const take = (signs: string): string | undefined => {
        const sign = rest[0];
        if (sign === undefined || !signs.includes(sign)) return undefined;
        rest = rest.slice(1);
        return sign;
    };
    const factor = (): number => {
        const sign = take("+-");
        if (sign) return sign === "-" ? -factor() : factor();
        const digits = NUMBER.exec(rest)?.[0] ?? "";
        rest = rest.slice(digits.length);
        return toNumber(digits);
    };
    const product = (): number => {
        let result = factor();
        for (let sign = take("*/"); sign; sign = take("*/"), steps++) result = sign === "*" ? result * factor() : result / factor();
        return result;
    };
    let result = product();
    for (let sign = take("+-"); sign; sign = take("+-"), steps++) result = sign === "+" ? result + product() : result - product();

    if (rest !== "" || !Number.isFinite(result)) return undefined;
    // 0.1 + 0.2 is 0.3 for people.
    return steps > 0 ? Number(result.toPrecision(15)) : result;
}

/** Whether there is something to work out, and not only a number. */
export function isSum(text: string): boolean {
    return /[\d.,\s][-+*/×÷−]/.test(text.replace(/\de[+-]?\d/gi, "0"));
}

/** "1,200" or "1,234,567", with this sign between the thousands. Nobody writes them with a zero in front: "0,125" has decimals. */
const hasThousands = (text: string, sign: string): boolean => new RegExp(`^[1-9]\\d{0,2}(\\${sign}\\d{3})+$`).test(text);

/** A number as people write it: with a point or a comma, and with thousands. "1,200" is one thousand two hundred. */
function toNumber(digits: string): number {
    const [, mantissa = "", exponent = ""] = /^([\d.,]*)(.*)$/.exec(digits)!;
    if (mantissa === "") return NaN;
    const last = Math.max(mantissa.lastIndexOf("."), mantissa.lastIndexOf(","));
    if (last < 0) return Number(digits);
    const sign = mantissa[last]!;
    const other = sign === "." ? "," : ".";
    const signs = mantissa.split(sign).length - 1;
    const isOnlyThousands = !mantissa.includes(other) && (sign === "," || signs > 1) && hasThousands(mantissa, sign);
    if (isOnlyThousands) return Number(mantissa.replaceAll(sign, "") + exponent);
    if (signs > 1) return NaN;
    const whole = mantissa.slice(0, last);
    if (whole.includes(other) && !hasThousands(whole, other)) return NaN;
    return Number(`${whole.replaceAll(other, "") || "0"}.${mantissa.slice(last + 1)}${exponent}`);
}
