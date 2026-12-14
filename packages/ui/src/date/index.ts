/**
 * Represents a resolved time unit, containing its
 * formatting name and its duration factor in milliseconds.
 */
export type RelativeTimeUnit = {
  factor: number;
  name: Intl.RelativeTimeFormatUnit;
};

const units: RelativeTimeUnit[] = [
  { name: "year", factor: 1000 * 60 * 60 * 24 * 365 },
  { name: "month", factor: 1000 * 60 * 60 * 24 * 30 },
  { name: "week", factor: 1000 * 60 * 60 * 24 * 7 },
  { name: "day", factor: 1000 * 60 * 60 * 24 },
  { name: "hour", factor: 1000 * 60 * 60 },
  { name: "minute", factor: 1000 * 60 },
  { name: "second", factor: 1000 },
];

/**
 * Resolves the optimal time unit for a given time difference
 * in milliseconds.
 *
 * Note: This function prioritizes performance and zero
 * dependencies over strict calendar accuracy.
 * It uses fixed mathematical approximations for larger units
 * (e.g., a month is strictly 30 days, a year is strictly 365 days).
 * It is designed for relative UI time formatting rather than precise
 * chronological calculations.
 *
 * @param diff - The time difference in milliseconds.
 * @returns The resolved time unit object containing the name and millisecond factor.
 */
export const getRelativeTimeUnit = (diff: number): RelativeTimeUnit =>
  units.find((unit) => Math.abs(diff) >= unit.factor) ?? units[6];

/**
 * Creates a string representing the relative time
 * from the given date.
 *
 * @see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/RelativeTimeFormat/RelativeTimeFormat | RelativeTimeFormat}
 */
export function getRelativeTimeString(
  date: Date,
  style: "long" | "short" | "narrow",
): string {
  const rtf = new Intl.RelativeTimeFormat("en", {
    localeMatcher: "best fit",
    numeric: "auto",
    style,
  });
  const diff = date.getTime() - Date.now();
  const unit = getRelativeTimeUnit(diff);

  return rtf.format(Math.round(diff / unit.factor), unit.name);
}

/**
 * Converts a unix timestamp to a Date Object.
 */
export const unixTsToDate = (ts: number): Date => new Date(ts * 1000);
