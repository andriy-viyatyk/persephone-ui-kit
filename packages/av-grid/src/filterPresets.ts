/** The ready values of a filter: those of the column, and the periods that every column with dates has. */
import { addDays, addMonths, today, type OpenDateRange } from "@persephone-ui/dates";
import { describe, fail } from "./errors.js";
import { gridTexts } from "./texts.js";
import type { Column, FilterPeriod, FilterPreset, FilterValuesPreset } from "./types.js";

type Presets = Pick<Column<any>, "filterPresets"> | undefined;

/** What a period without a page of its own needs: the ids and their days. Their names are in `gridTexts.filterPeriods`. */
const PERIODS: Record<keyof typeof gridTexts.filterPeriods, (today: string) => OpenDateRange> = {
    "last-7-days": (today) => ({ from: addDays(today, -6), to: today }),
    "last-30-days": (today) => ({ from: addDays(today, -29), to: today }),
    "this-month": (today) => monthOf(today),
    "last-month": (today) => monthOf(addMonths(today, -1)),
    "this-year": (today) => ({ from: `${today.slice(0, 4)}-01-01`, to: `${today.slice(0, 4)}-12-31` }),
    "next-30-days": (today) => ({ from: today, to: addDays(today, 29) }),
};

/** All days of the month that `date` is in. */
function monthOf(date: string): OpenDateRange {
    const from = `${date.slice(0, 7)}-01`;
    return { from, to: addDays(addMonths(from, 1), -1) };
}

const isPeriod = (preset: FilterPreset): preset is FilterPeriod => "id" in preset;

function presetsOf(column: Presets): readonly FilterPreset[] | undefined {
    const { filterPresets } = column ?? {};
    if (typeof filterPresets !== "function") return filterPresets;
    try {
        const presets = filterPresets();
        validateFilterPresets(presets, "`filterPresets()`");
        return presets;
    } catch (error) {
        console.warn("av-grid: `filterPresets` failed:", error);
        return undefined;
    }
}

/** The rows above the list. */
export function valuePresetsOf(column: Presets): readonly FilterValuesPreset[] {
    return (presetsOf(column) ?? []).filter((preset) => !isPeriod(preset)) as FilterValuesPreset[];
}

/** The buttons below the calendar. Those of the column take the place of the built-in ones; `[]` leaves them out. */
export function periodsOf(column: Presets): readonly FilterPeriod[] {
    const presets = presetsOf(column);
    const own = presets?.filter(isPeriod) ?? [];
    return own.length > 0 || presets?.length === 0 ? own : builtIn();
}

function builtIn(): FilterPeriod[] {
    return Object.entries(PERIODS).map(([id, daysOf]) => ({
        id,
        label: gridTexts.filterPeriods[id as keyof typeof PERIODS],
        value: ({ today }) => daysOf(today),
    }));
}

/** Also a built-in one that the column doesn't offer: a stored filter may have it. */
export function periodOf(id: string, column: Presets): FilterPeriod | undefined {
    const isIt = (period: FilterPeriod) => period.id === id;
    return periodsOf(column).find(isIt) ?? builtIn().find(isIt);
}

/** Its first and its last day, as of today. */
export function daysOf({ value }: FilterPeriod): OpenDateRange {
    return typeof value === "function" ? value({ today: today() }) : value;
}

/** `Column.filterPresets`, or what its function has given. */
export function validateFilterPresets(presets: unknown, where: string): void {
    if (!Array.isArray(presets)) fail(`${where} must be an array such as [{ label: "My projects", values: ["a", "b"] }], but was ${describe(presets)}.`);
    const ids = new Set<string>();
    presets.forEach((preset, index) => {
        const at = `${where}[${index}]`;
        if (!preset || typeof preset !== "object" || typeof preset.label !== "string") fail(`${at} must be an object with a \`label\`, but was ${describe(preset)}.`);
        if (("values" in preset) === ("id" in preset)) {
            fail(`${at} must have \`values\` for a list, { label, values: ["a", "b"] }, or \`id\` and \`value\` for dates, { id: "today", label, value: ({ today }) => ({ from: today, to: today }) }.`);
        }
        if ("values" in preset) {
            if (!Array.isArray(preset.values)) fail(`${at}.values must be an array, but was ${describe(preset.values)}.`);
            return;
        }
        if (typeof preset.id !== "string" || !preset.id) fail(`${at}.id must be a text. It is stored with the filter, so keep it stable.`);
        if (ids.has(preset.id)) fail(`${where} has the id "${preset.id}" twice.`);
        ids.add(preset.id);
        if (typeof preset.value !== "function" && (typeof preset.value !== "object" || !preset.value)) {
            fail(`${at}.value must be { from, to }, or a function that returns it, but was ${describe(preset.value)}.`);
        }
    });
}
