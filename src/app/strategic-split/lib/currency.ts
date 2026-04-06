const MAX_INTEGER_DIGITS = 10;
const CURRENCY_PATTERN = new RegExp(
  `^\\d{0,${MAX_INTEGER_DIGITS}}(\\.\\d{0,2})?$`,
);

const formatWholeWithCommas = (whole: string): string =>
  whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");

export const parseCurrencyToCents = (
  value: string | number | bigint,
): bigint | null => {
  const normalized =
    typeof value === "string" ? value.trim() : value.toString().trim();

  if (!normalized) {
    return 0n;
  }

  const sanitized = normalized.replace(/,/g, "");
  if (!CURRENCY_PATTERN.test(sanitized)) {
    return null;
  }

  const [whole = "0", decimal = ""] = sanitized.split(".");
  const wholePart = BigInt(whole || "0");
  const decimalPart = BigInt(decimal.padEnd(2, "0").slice(0, 2) || "0");

  return wholePart * 100n + decimalPart;
};

export const sanitizeCurrencyInput = (rawValue: string): string => {
  const filtered = rawValue.replace(/[^\d.]/g, "");
  const [integerPart = "", ...decimalParts] = filtered.split(".");
  const cappedIntegerPart = integerPart.slice(0, MAX_INTEGER_DIGITS);

  if (decimalParts.length === 0) {
    return cappedIntegerPart;
  }

  const mergedDecimals = decimalParts.join("").slice(0, 2);

  return `${cappedIntegerPart}.${mergedDecimals}`;
};

export const isValidCurrencyInput = (
  value: string | number | bigint,
): boolean => parseCurrencyToCents(value) !== null;

export const toCents = (value: string | number | bigint): bigint =>
  parseCurrencyToCents(value) ?? 0n;

export const fromCents = (cents: bigint): string => {
  const sign = cents < 0n ? "-" : "";
  const absolute = cents < 0n ? -cents : cents;
  const whole = absolute / 100n;
  const fraction = absolute % 100n;

  return `${sign}${whole.toString()}.${fraction.toString().padStart(2, "0")}`;
};

export const formatCurrency = (cents: bigint): string => {
  const sign = cents < 0n ? "-" : "";
  const absolute = cents < 0n ? -cents : cents;
  const whole = absolute / 100n;
  const fraction = absolute % 100n;

  return `${sign}$${formatWholeWithCommas(whole.toString())}.${fraction
    .toString()
    .padStart(2, "0")}`;
};
