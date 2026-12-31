const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Parse a YYYY-MM-DD (or ISO) string into a UTC midnight Date object.
 * Returns null if invalid.
 */
const parseUTCDate = (input) => {
  if (!input) return null;

  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return null;
    return new Date(Date.UTC(input.getUTCFullYear(), input.getUTCMonth(), input.getUTCDate()));
  }

  if (typeof input === 'string') {
    const match = input.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      const year = Number(match[1]);
      const month = Number(match[2]);
      const day = Number(match[3]);
      const date = new Date(Date.UTC(year, month - 1, day));
      if (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
      ) {
        return date;
      }
      return null;
    }
  }

  const fallback = new Date(input);
  if (Number.isNaN(fallback.getTime())) return null;
  return new Date(Date.UTC(fallback.getUTCFullYear(), fallback.getUTCMonth(), fallback.getUTCDate()));
};

/**
 * Get today's date normalized to UTC midnight.
 * Uses local calendar date so users in non-UTC timezones can apply for "today".
 */
const getTodayUTC = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
};

/**
 * Inclusive calendar day count between two UTC midnight dates.
 */
const calculateLeaveDays = (startDate, endDate) => {
  const start = parseUTCDate(startDate);
  const end = parseUTCDate(endDate);
  if (!start || !end) return 0;
  return Math.floor((end.getTime() - start.getTime()) / MS_PER_DAY) + 1;
};

/**
 * Format a Date object to YYYY-MM-DD string (UTC).
 */
const formatDateISO = (date) => {
  const d = parseUTCDate(date);
  if (!d) return '';
  return d.toISOString().slice(0, 10);
};

module.exports = {
  parseUTCDate,
  getTodayUTC,
  calculateLeaveDays,
  formatDateISO,
  MS_PER_DAY,
};
