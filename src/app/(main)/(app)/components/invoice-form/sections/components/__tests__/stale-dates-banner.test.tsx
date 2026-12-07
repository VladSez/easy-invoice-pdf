// @vitest-environment happy-dom

import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import type { InvoiceData, SupportedLanguages } from "@/app/schema";
import "@testing-library/jest-dom/vitest";

import { trackEvent } from "@/lib/analytics/track-event";

vi.mock("sonner", () => {
  return {
    toast: {
      success: vi.fn(),
    },
  };
});

vi.mock("@/lib/analytics/track-event", () => {
  return { trackEvent: vi.fn() };
});

import { StaleDatesBanner } from "../stale-dates-banner";

/** What both banner events carry when every field in {@link STALE_PROPS} is stale. */
const ALL_STALE_EVENT_DATA = {
  stale_fields:
    "invoiceNumber,dateOfIssue,dateOfServiceStart,dateOfService,paymentDue",
  stale_fields_count: 5,
  invoice_language: "en",
  device: "desktop",
};

/** Frozen "now" for the whole suite: 15 September 2026, mid-month. */
const NOW = new Date("2026-09-15T10:00:00.000Z");

/** Every date below is stale relative to {@link NOW}. */
const STALE_PROPS = {
  dateOfIssue: "2026-06-10",
  dateOfService: "2026-06-30",
  dateOfServiceStart: "2026-06-01",
  invoiceNumberValue: "1/06-2026",
  // Before the date of issue, the one way a payment due date counts as stale.
  paymentDue: "2026-06-05",
  selectedDateFormat: "MMMM D, YYYY",
  isMobile: false,
};

/**
 * Renders the banner and, unless `expand` is false, unfolds its list of changes so the
 * rows can be asked about (a single stale field shows its change inline, with no list).
 */
function renderBanner({
  language = "en",
  setValue = vi.fn(),
  expand = true,
  ...overrides
}: {
  language?: SupportedLanguages;
  setValue?: ReturnType<typeof vi.fn>;
  expand?: boolean;
} & Partial<typeof STALE_PROPS> = {}) {
  const result = render(
    <StaleDatesBanner
      {...STALE_PROPS}
      {...overrides}
      language={language}
      setValue={
        setValue as unknown as Parameters<
          typeof StaleDatesBanner
        >[0]["setValue"]
      }
    />,
  );

  const showChanges = within(getBanner()).queryByRole("button", {
    name: /show changes/i,
  });

  if (expand && showChanges) {
    fireEvent.click(showChanges);
  }

  return result;
}

function getBanner() {
  return screen.getByTestId("out-of-date-dates-helper");
}

/** Field labels of the listed changes, in DOM order. */
function getRowLabels() {
  return within(getBanner())
    .getAllByRole("term")
    .map((term) => {
      return term.textContent;
    });
}

function getRow(label: string) {
  const term = within(getBanner()).getByText(label, { selector: "dt" });
  const row = term.parentElement;

  if (!row) {
    throw new Error(`No row found for "${label}"`);
  }

  return row;
}

describe("StaleDatesBanner", () => {
  beforeAll(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  afterAll(() => {
    vi.useRealTimers();
  });

  it("lists every stale field, in the same order as the form", () => {
    renderBanner();

    expect(
      within(getBanner()).getByText("5 fields are out of date"),
    ).toBeVisible();

    // The banner walks the invoice in the same order as the fields do, and
    // service period start has to come above service period end so the two read
    // as a range rather than backwards.
    expect(getRowLabels()).toEqual([
      "Invoice number",
      "Date of issue",
      "Service period start",
      "Service period end",
      "Payment due",
    ]);
  });

  it("keeps service period start above service period end when they are the only stale fields", () => {
    renderBanner({
      dateOfIssue: "2026-09-15",
      paymentDue: "2026-09-29",
      invoiceNumberValue: "1/09-2026",
      dateOfServiceStart: "2026-08-31",
      dateOfService: "2026-08-31",
    });

    expect(getRowLabels()).toEqual([
      "Service period start",
      "Service period end",
    ]);
  });

  it("folds the list of changes away until asked for", () => {
    renderBanner({ expand: false });

    const toggle = within(getBanner()).getByRole("button", {
      name: /show changes/i,
    });

    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(within(getBanner()).queryAllByRole("term")).toHaveLength(0);

    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle).toHaveAccessibleName(/hide changes/i);
    expect(getRowLabels()).toHaveLength(5);
  });

  it("tracks opening the list of changes, but not folding it away", () => {
    renderBanner({ expand: false });

    const toggle = within(getBanner()).getByRole("button", {
      name: /show changes/i,
    });

    fireEvent.click(toggle);

    expect(trackEvent).toHaveBeenCalledExactlyOnceWith({
      event: "stale_dates_show_changes_clicked",
      data: ALL_STALE_EVENT_DATA,
    });

    fireEvent.click(toggle);

    expect(trackEvent).toHaveBeenCalledOnce();
  });

  it("names a single stale field and shows its change inline, with a fix for just that field", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const setValue = vi.fn();

    renderBanner({
      dateOfIssue: "2026-09-15",
      dateOfServiceStart: "2026-09-01",
      dateOfService: "2026-09-30",
      invoiceNumberValue: "1/08-2026",
      // due 30 days after a current date of issue: a choice, not out of date
      paymentDue: "2026-10-15",
      setValue,
    });

    const banner = getBanner();

    expect(
      within(banner).getByText("Invoice number isn’t for this month"),
    ).toBeVisible();
    expect(within(banner).getByText("1/08-2026")).toBeVisible();
    expect(within(banner).getByText("1/09-2026")).toBeVisible();
    // nothing to fold away
    expect(
      within(banner).queryByRole("button", { name: /show changes/i }),
    ).not.toBeInTheDocument();

    await user.click(
      within(banner).getByRole("button", { name: "Use 1/09-2026" }),
    );

    expect(setValue.mock.calls).toEqual([
      ["invoiceNumberObject.value", "1/09-2026"],
    ]);
    expect(trackEvent).toHaveBeenCalledExactlyOnceWith({
      event: "stale_dates_single_fix_clicked",
      data: {
        stale_fields: "invoiceNumber",
        invoice_language: "en",
        device: "desktop",
      },
    });
  });

  it("moves the payment due date along when the date of issue is the only stale field", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const setValue = vi.fn();

    renderBanner({
      dateOfIssue: "2026-09-10",
      // 7 days after issue: a payment term, kept
      paymentDue: "2026-09-17",
      dateOfServiceStart: "2026-09-01",
      dateOfService: "2026-09-30",
      invoiceNumberValue: "1/09-2026",
      setValue,
    });

    expect(
      within(getBanner()).getByText("Date of issue isn’t today"),
    ).toBeVisible();
    expect(within(getBanner()).getByText("(today)")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Use today" }));

    expect(setValue.mock.calls).toEqual([
      ["dateOfIssue", "2026-09-15"],
      ["paymentDue", "2026-09-22"],
    ]);
  });

  it("suggests 14 days after issue for a payment due date before the date of issue", () => {
    renderBanner();

    const row = getRow("Payment due");

    expect(within(row).getByText("June 5, 2026")).toBeVisible();
    expect(within(row).getByText("September 29, 2026")).toBeVisible();
    expect(within(row).getByText("(date of issue + 14 days)")).toBeVisible();
  });

  it("leaves a payment due date after the date of issue out, but keeps its term on update", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const setValue = vi.fn();

    // due 10 days after the stale date of issue
    renderBanner({ paymentDue: "2026-06-20", setValue });

    expect(
      within(getBanner()).queryByText("Payment due", { selector: "dt" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /update all/i }));

    expect(setValue).toHaveBeenCalledWith("paymentDue", "2026-09-25");
  });

  it("falls back to a placeholder when a date is not set", () => {
    renderBanner({ paymentDue: "" });

    expect(within(getRow("Payment due")).getByText("(not set)")).toBeVisible();
  });

  describe("localised dates", () => {
    it("renders both the old and the suggested date in English", () => {
      renderBanner({ language: "en" });

      const row = getRow("Date of issue");

      expect(within(row).getByText("June 10, 2026")).toBeVisible();
      expect(within(row).getByText("September 15, 2026")).toBeVisible();
    });

    it("renders both the old and the suggested date in the invoice PDF language", () => {
      renderBanner({ language: "fr" });

      const row = getRow("Date of issue");

      expect(within(row).getByText("juin 10, 2026")).toBeVisible();
      expect(within(row).getByText("septembre 15, 2026")).toBeVisible();
    });

    it.each([
      ["pl", "wrzesień 30, 2026"],
      ["de", "September 30, 2026"],
      ["es", "septiembre 30, 2026"],
      ["ru", "сентябрь 30, 2026"],
      ["uk", "вересень 30, 2026"],
      ["it", "settembre 30, 2026"],
      ["nl", "september 30, 2026"],
      ["pt", "setembro 30, 2026"],
    ] as const)(
      "renders the end-of-month suggestion in %s",
      (language, expected) => {
        renderBanner({ language });

        expect(
          within(getRow("Service period end")).getByText(expected),
        ).toBeVisible();
      },
    );

    it("respects the selected date format on top of the language", () => {
      renderBanner({ language: "pl", selectedDateFormat: "D MMM YYYY" });

      expect(
        within(getRow("Date of issue")).getByText("15 wrz 2026"),
      ).toBeVisible();
    });

    it("leaves a numeric date format identical across languages", () => {
      renderBanner({ language: "ru", selectedDateFormat: "YYYY-MM-DD" });

      expect(
        within(getRow("Date of issue")).getByText("2026-09-15"),
      ).toBeVisible();
    });

    it("keeps the invoice number suggestion language-independent", () => {
      renderBanner({ language: "ru" });

      expect(
        within(getRow("Invoice number")).getByText("1/09-2026"),
      ).toBeVisible();
    });
  });

  it("works the dates out when clicked, not when the banner was drawn", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const setValue = vi.fn();

    renderBanner({ setValue });

    // the editor sat open past midnight into a new month, with no re-render
    // (local time, so the test holds in any timezone CI runs in)
    vi.setSystemTime(new Date(2026, 9, 1, 0, 5));

    try {
      await user.click(screen.getByRole("button", { name: /update all/i }));
    } finally {
      vi.setSystemTime(NOW);
    }

    expect(Object.fromEntries(setValue.mock.calls)).toEqual({
      "invoiceNumberObject.value": "1/10-2026",
      dateOfIssue: "2026-10-01",
      dateOfServiceStart: "2026-10-01",
      dateOfService: "2026-10-31",
      paymentDue: "2026-10-15",
    });
  });

  it("keeps the payment term when only the payment due date is fixed after midnight", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const setValue = vi.fn();

    // everything current except the payment due date, which is not set
    renderBanner({
      dateOfIssue: "2026-09-15",
      dateOfServiceStart: "2026-09-01",
      dateOfService: "2026-09-30",
      invoiceNumberValue: "1/09-2026",
      paymentDue: "",
      setValue,
    });

    // the editor sat open past midnight, with no re-render
    vi.setSystemTime(new Date(2026, 8, 16, 0, 5));

    try {
      await user.click(
        screen.getByRole("button", { name: "Use September 29, 2026" }),
      );
    } finally {
      vi.setSystemTime(NOW);
    }

    // 14 days after the date of issue the invoice still has, as the button said
    expect(setValue.mock.calls).toEqual([["paymentDue", "2026-09-29"]]);
  });

  it("updates every stale date to the current month when clicked", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const setValue = vi.fn();

    renderBanner({ setValue, expand: false });

    await user.click(screen.getByRole("button", { name: /update all/i }));

    const calls = Object.fromEntries(setValue.mock.calls) as Record<
      keyof InvoiceData | "invoiceNumberObject.value",
      string
    >;

    expect(calls).toEqual({
      dateOfServiceStart: "2026-09-01",
      dateOfService: "2026-09-30",
      dateOfIssue: "2026-09-15",
      "invoiceNumberObject.value": "1/09-2026",
      paymentDue: "2026-09-29",
    });
    expect(trackEvent).toHaveBeenCalledExactlyOnceWith({
      event: "stale_dates_update_all_clicked",
      data: ALL_STALE_EVENT_DATA,
    });
  });
});
