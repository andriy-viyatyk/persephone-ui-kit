// @vitest-environment happy-dom
import { afterEach, expect, test, vi } from "vitest";
import { Calendar } from "./Calendar.js";
import { DualCalendar } from "./DualCalendar.js";

afterEach(() => document.body.replaceChildren());

const press = (root: HTMLElement, key: string) => {
    const stop = root.querySelector<HTMLElement>('[tabindex="0"][data-date]')!;
    stop.focus();
    stop.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
};

test("Calendar: the month that the user has gone to is the present one", () => {
    const onMonthChange = vi.fn();
    const calendar = new Calendar({ month: "2026-03", onMonthChange });
    document.body.append(calendar.mount());
    press(calendar.root, "PageDown");
    expect(calendar.month).toBe("2026-04");
    expect(onMonthChange).toHaveBeenCalledWith("2026-04");
    calendar.update({ month: "2026-04", weeks: "month" });
    expect(calendar.month).toBe("2026-04");
    calendar.update({ month: "2026-03" });
    expect(calendar.month).toBe("2026-03");
});

test("Calendar: another value goes to its month, unless the page gives a month too", () => {
    const calendar = new Calendar({ month: "2026-03" });
    document.body.append(calendar.mount());
    calendar.update({ value: "2026-07-05", month: "2026-03" });
    expect(calendar.month).toBe("2026-03");
    calendar.update({ value: "2026-08-05" });
    expect(calendar.month).toBe("2026-08");
    calendar.update({ value: "2026-08-05", month: undefined, weekStart: 0 });
    expect(calendar.month).toBe("2026-08");
});

test("DualCalendar: the same months, given again, don't take the user back", () => {
    const calendar = new DualCalendar({ months: ["2026-03", "2026-04"] });
    document.body.append(calendar.mount());
    press(calendar.root, "PageUp");
    const { months } = calendar;
    expect(months[0]).toBe("2026-02");
    calendar.update({ months, orientation: "vertical" });
    expect(calendar.months).toEqual(months);
    calendar.update({ months: ["2026-03", "2026-04"] });
    expect(calendar.months).toEqual(["2026-03", "2026-04"]);
});

test("DualCalendar: orientation auto goes by the width of the window, also later", () => {
    const resize = (width: number) => {
        vi.stubGlobal("innerWidth", width);
        window.dispatchEvent(new Event("resize"));
    };
    resize(1000);
    const calendar = new DualCalendar({ orientation: "auto", months: ["2026-03", "2026-04"] });
    document.body.append(calendar.mount());
    const look = () => calendar.root.dataset.orientation;
    expect(look()).toBeUndefined();
    resize(400);
    expect(look()).toBe("vertical");
    calendar.update({ size: "large" });
    resize(600); // enough for two months, but not for large ones
    expect(look()).toBe("vertical");
    resize(1000);
    expect(look()).toBeUndefined();
    calendar.dispose();
    resize(400);
    expect(look()).toBeUndefined();
    vi.unstubAllGlobals();
});
