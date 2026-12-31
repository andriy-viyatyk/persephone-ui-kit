/** 1 is the size in which the picture was made. */
const STEPS = [0.1, 0.25, 0.33, 0.5, 0.67, 0.75, 1, 1.25, 1.5, 2, 3, 4, 6, 8, 10];
const LEAST = 0.1;
const MOST = 10;

export interface Size {
    width: number;
    height: number;
}

/** So large that all of the picture is seen, with `margin` around it. Only with `enlarge` more than 1. */
export function fitZoom(picture: Size, box: Size, margin: number, enlarge: boolean): number {
    const across = Math.max(1, box.width - 2 * margin) / picture.width;
    const down = Math.max(1, box.height - 2 * margin) / picture.height;
    return Math.min(across, down, enlarge ? Infinity : 1);
}

/** A picture that fits only when it is very small, or very large, can be zoomed as far as that. */
export function limitZoom(zoom: number, fit: number): number {
    return Math.max(Math.min(LEAST, fit), Math.min(Math.max(MOST, fit * 4), zoom));
}

/** The next step for a button or a key. The zoom that fits is one of them. */
export function nextStep(zoom: number, fit: number, direction: 1 | -1): number {
    const steps = [...STEPS, fit, fit * 2, fit * 4].filter((step) => limitZoom(step, fit) === step).sort((a, b) => a - b);
    // Two steps that are almost the same would look as if a click did nothing.
    return direction > 0
        ? (steps.find((step) => step > zoom * 1.04) ?? limitZoom(Infinity, fit))
        : (steps.findLast((step) => step < zoom / 1.04) ?? limitZoom(0, fit));
}

/** Of the mouse wheel, of two fingers on a touchpad, and of spreading them, which comes as a wheel with Ctrl. */
export function wheelFactor(event: WheelEvent): number {
    const pixels = event.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? event.deltaY : Math.sign(event.deltaY) * 100;
    const speed = event.ctrlKey && Math.abs(pixels) < 50 ? 0.01 : 0.0015;
    return Math.max(0.5, Math.min(2, Math.exp(-pixels * speed)));
}
