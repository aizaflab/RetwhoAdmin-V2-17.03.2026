import type { ReportWindow } from "../_types/retailer-pos.types";

/**
 * The history a store is connected with. The connector decides how many days and
 * which periods it sends, so the admin no longer chooses: this is only what the
 * older way of reading the POS (the one that needs a window) is started with.
 */
export const DEFAULT_REPORT_WINDOW: ReportWindow = {
  days: 7,
  kinds: ["shift", "day"],
};

/** The words for a chosen history. */
export const describeWindow = (window: ReportWindow | null | undefined) => {
  const what = window?.kinds?.length
    ? window.kinds.length === 2
      ? "shifts and days"
      : window.kinds[0] === "shift"
        ? "shifts"
        : "days"
    : null;

  if (window?.periods) {
    return `the last ${window.periods} ${window.periods === 1 ? "period" : "periods"}`;
  }

  if (window?.days) {
    return `the last ${window.days} ${window.days === 1 ? "day" : "days"}${what ? `: ${what}` : ""}`;
  }

  return "all the history the POS has";
};
