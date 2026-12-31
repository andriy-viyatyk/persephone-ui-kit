/** All in pixels of the page, only `scale` is not. */
export interface MinimapInput {
    /** Of what is scrolled: its whole height, the part in view, how far it is scrolled, its width. */
    scrollHeight: number;
    clientHeight: number;
    scrollTop: number;
    clientWidth: number;
    /** Of the minimap */
    width: number;
    height: number;
}

export interface MinimapPlace {
    /** How much smaller the copy is */
    scale: number;
    /** How far the copy is moved up, when all of it is higher than the minimap */
    offset: number;
    /** The mark of what is in view */
    markTop: number;
    markHeight: number;
    /** How far the mark can move, and what it scrolls on this way */
    markWay: number;
    scrollWay: number;
}

/** The content of a narrow panel isn't shown larger than that; text in it would no longer be a picture. */
const LARGEST = 0.25;

/** Where the copy and the mark are. The mark goes from the top of the minimap to its end, while the content does the same. */
export function placeMinimap({ scrollHeight, clientHeight, scrollTop, clientWidth, width, height }: MinimapInput): MinimapPlace {
    const scale = clientWidth > 0 ? Math.min(LARGEST, width / clientWidth) : 0;
    const scrollWay = Math.max(0, scrollHeight - clientHeight);
    const markHeight = clientHeight * scale;
    const markWay = Math.max(0, Math.min(scrollHeight * scale, height) - markHeight);
    const top = Math.max(0, Math.min(scrollTop, scrollWay));
    const markTop = scrollWay > 0 ? (top / scrollWay) * markWay : 0;
    return { scale, offset: top * scale - markTop, markTop, markHeight, markWay, scrollWay };
}

/** The scrollTop that brings the place at `y` of the minimap into the middle. */
export function scrollTopAt(y: number, place: MinimapPlace, clientHeight: number): number {
    if (place.scale === 0) return 0;
    return Math.max(0, Math.min((y + place.offset) / place.scale - clientHeight / 2, place.scrollWay));
}
