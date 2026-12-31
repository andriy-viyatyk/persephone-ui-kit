// @vitest-environment happy-dom
import { afterEach, expect, test, vi } from "vitest";
import { PathInput, type PathInputProps } from "./PathInput.js";

afterEach(() => document.body.replaceChildren());

function show(props: PathInputProps) {
    const field = new PathInput(props);
    document.body.append(field.mount());
    const input = field.root as HTMLInputElement;
    const type = (text: string) => {
        input.focus();
        input.value = text;
        input.dispatchEvent(new Event("input", { bubbles: true }));
    };
    return { field, input, type };
}

test("what is typed stays, when the page only gives its state again", () => {
    const { field, input, type } = show({ value: "news" });
    type("news/loc");
    field.update({ value: "news", placeholder: "Folder" });
    expect(input.value).toBe("news/loc");
    field.update({ value: "weather" });
    expect(input.value).toBe("weather");
});

test("the page can put back a path that it refuses, and still gets one of which it has taken every letter", () => {
    const onChange = vi.fn();
    const { field, input, type } = show({ value: "news", onChange });
    type("other");
    input.blur();
    expect(onChange).toHaveBeenLastCalledWith("other");
    field.update({ value: "news" });
    expect(input.value).toBe("news");

    type("news/local");
    field.update({ value: "news/local" });
    input.blur();
    expect(onChange).toHaveBeenLastCalledWith("news/local");
});
