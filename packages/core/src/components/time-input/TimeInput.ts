import { dateDefaults } from "../../dates/dates.js";
import { checkTime, checkTimeRules, formatTime, timeOf, timeProblemOf, type TimeProblem, type TimeRules } from "../../dates/times.js";
import { swallowSecondClick } from "../../floating/secondClick.js";
import { texts } from "../../texts.js";
import { MaskedField, type MaskedFieldProps, type Typed } from "../masked-input/MaskedField.js";
import type { MaskProps } from "../masked-input/MaskedInput.js";
import { partsOf, timeIn, timeMask } from "./timeMask.js";
import { TimePanel, type TimePanelProps } from "./TimePanel.js";

/** `value` is "14:30", or `null`. */
export interface TimeInputProps extends MaskedFieldProps<string>, TimeRules {
    /** What is typed can't be taken, and why, or it is right again: `undefined`. */
    onProblem?: ((problem: TimeProblem | undefined) => void) | undefined;
    /** Minutes from one to the next in the dropdown, a divisor of 60. Every minute can be typed. */
    step?: number | undefined;
    /** `false`: 02:30 PM in place of 14:30. `dateDefaults.hours24` is for the whole page. */
    hours24?: boolean | undefined;
}

const STEP = 5;

/** A field for a time of day: the user types it, or chooses hour and minute below the field. */
export class TimeInput extends MaskedField<string, TimeProblem, TimeInputProps, TimePanel> {
    protected override readonly icon = "clock";

    constructor(props: TimeInputProps = {}) {
        super(props);
    }

    protected override get chooseText(): string {
        return texts.chooseTime;
    }

    protected override onMount(): void {
        super.onMount();
        this.root.classList.add("pk-time-input");
        this.showForm();
    }

    protected override onUpdate(changes: Partial<TimeInputProps>): void {
        super.onUpdate(changes);
        this.showForm();
        this.chooser?.update(this.panelProps());
    }

    protected override check(props: TimeInputProps): void {
        checkTimeRules(props);
        if (props.value != null) checkTime(props.value, "value");
        const { step = STEP } = props;
        if (!(Number.isInteger(step) && step > 0 && 60 % step === 0)) throw new Error(`step: ${step} must be a divisor of 60, such as 5 or 15.`);
    }

    private get hours24(): boolean {
        return this.props.hours24 ?? dateDefaults.hours24;
    }

    /** For its width in a toolbar */
    private showForm(): void {
        this.root.dataset.hours = this.form;
    }

    protected override get form(): string {
        return this.hours24 ? "24" : "12";
    }

    protected override createMask(): MaskProps {
        return timeMask(this.hours24);
    }

    protected override textsOf(value: string | null): string[] | undefined {
        if (value === null) return undefined;
        return partsOf({ hour: Number(value.slice(0, 2)), minute: Number(value.slice(3)), half: undefined }, this.hours24);
    }

    /** An hour alone is the full hour. */
    protected override read(parts: readonly string[]): Typed<string, TimeProblem> {
        const { hour, minute = 0 } = timeIn(parts);
        if (hour === undefined) return { value: undefined };
        const value = timeOf(hour, minute);
        return { value, problem: timeProblemOf(value, this.props) };
    }

    protected override isSame(a: string | null, b: string | null): boolean {
        return a === b;
    }

    protected override explain(problem: TimeProblem): string {
        const { min = null, max = null } = this.props;
        switch (problem) {
            case "text":
                return texts.noTime;
            case "min":
                return texts.timeTooEarly.replace("{time}", formatTime(min, this.hours24));
            case "max":
                return texts.timeTooLate.replace("{time}", formatTime(max, this.hours24));
        }
    }

    // Below the field. What is chosen there is as good as typed: it is taken when the dropdown closes, and not with Escape.

    private panelProps(): Omit<TimePanelProps, "onChoose"> {
        const { min, max, step = STEP } = this.props;
        return { min, max, step, hours24: this.hours24, time: timeIn(this.parts) };
    }

    protected override createChooser(): TimePanel {
        return new TimePanel({
            ...this.panelProps(),
            onChoose: (time, event, isLast) => {
                this.type(partsOf(time, this.hours24));
                if (!isLast) return;
                swallowSecondClick(event);
                this.close();
            },
        });
    }

    protected override showInChooser(panel: TimePanel): void {
        panel.update({ time: timeIn(this.parts) });
    }
}
