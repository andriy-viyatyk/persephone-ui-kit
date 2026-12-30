import { texts } from "../../texts.js";

/** What of a range the user enters: one of its ends, or both. */
export type Ends = "from" | "to" | "range";

const ENDS: Ends[] = ["from", "to", "range"];
let lastId = 0;

/** The switch From, To, Range, for everything that has a range which may have only one end. */
export class EndsSwitch {
    readonly root = document.createElement("div");
    private readonly radios = ENDS.map(() => document.createElement("input"));

    /** `onChange`: the user has switched. */
    constructor(label: string, onChange: (ends: Ends, event: Event) => void) {
        const { root, radios } = this;
        const name = `pk-ends-${++lastId}`;
        root.className = "pk-segments";
        root.dataset.size = "small";
        root.setAttribute("role", "radiogroup");
        root.setAttribute("aria-label", label);
        radios.forEach((radio, index) => {
            const ends = ENDS[index]!;
            const segment = document.createElement("label");
            radio.type = "radio";
            radio.name = name;
            segment.append(radio, texts[ends]);
            root.append(segment);
            radio.addEventListener("change", (event) => onChange(ends, event));
        });
    }

    show(ends: Ends): void {
        this.radios.forEach((radio, index) => (radio.checked = ENDS[index] === ends));
    }
}

/** What the switch shows for a range. */
export function endsOf(range: { from: unknown; to: unknown } | null): Ends {
    if (range === null || (range.from !== null && range.to !== null)) return "range";
    return range.from === null ? "to" : "from";
}
