import { describe, expect, it } from "vitest";
import { placeMinimap, scrollTopAt } from "./minimapPlace.js";

const page = { clientWidth: 1200, clientHeight: 800, width: 120, height: 800 };

describe("placeMinimap", () => {
    it("shows all of a page that fits, with the mark on what is in view", () => {
        const place = placeMinimap({ ...page, scrollHeight: 4000, scrollTop: 1600 });
        expect(place).toEqual({ scale: 0.1, offset: 0, markTop: 160, markHeight: 80, markWay: 320, scrollWay: 3200 });
    });

    it("moves a higher copy so that both ends are reached", () => {
        const at = (scrollTop: number) => placeMinimap({ ...page, scrollHeight: 40000, scrollTop });
        expect(at(0)).toMatchObject({ offset: 0, markTop: 0 });
        expect(at(39200)).toMatchObject({ offset: 3200, markTop: 720 });
        const { offset, markTop } = at(19600);
        expect(markTop).toBe(360);
        expect(offset + markTop).toBeCloseTo(1960); // the mark lies on what is in view
    });

    it("has nothing to scroll when everything is in view", () => {
        expect(placeMinimap({ ...page, scrollHeight: 800, scrollTop: 0 })).toMatchObject({ scrollWay: 0, markTop: 0, markWay: 0 });
    });

    it("doesn't enlarge a narrow content above a quarter, and stands no width at all", () => {
        expect(placeMinimap({ ...page, clientWidth: 200, scrollHeight: 4000, scrollTop: 0 }).scale).toBe(0.25);
        expect(placeMinimap({ ...page, clientWidth: 0, scrollHeight: 0, clientHeight: 0, scrollTop: 0 })).toMatchObject({ scale: 0, offset: 0, markTop: 0 });
    });
});

describe("scrollTopAt", () => {
    it("brings the place into the middle, as far as there is content", () => {
        const place = placeMinimap({ ...page, scrollHeight: 4000, scrollTop: 0 });
        expect(scrollTopAt(200, place, 800)).toBe(1600);
        expect(scrollTopAt(5, place, 800)).toBe(0);
        expect(scrollTopAt(399, place, 800)).toBe(3200);
    });
});
