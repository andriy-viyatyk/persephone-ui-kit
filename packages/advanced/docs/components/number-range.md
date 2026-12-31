---
title: "Number range"
summary: "From a number, up to a number, or both, for a filter. It can be typed, or entered with the mouse alone on a small calculator."
---

# Number range

`import { NumberRange } from "@persephone-ui/advanced";`

## Rules

- For a filter or a search. In a form where two numbers always belong together take two inputs.
- Give it extent when you know the least and the greatest number: they stand in the empty fields, and tell the user what to expect.
- Both numbers belong to the range.
- While problem is set, value is still the range before. Don't let the user apply it then.
- It has no ground of its own. Put it on a panel, or into a popover. 220 px are enough for its width.

## Options and members

- `value`: { from: 100, to: 250 }, or null. One of the two may be null: { from: 100, to: null } is from 100 on.
- `onChange(value)`: The user has entered another range. It comes while they type, as soon as there is a number.
- `problem, onProblem(problem)`: Why it can't be taken: “text” (no number, or a sum that isn't finished), “order” (the first number is greater than the second one). undefined when it is right again.
- `onEnter()`: Enter, when there is nothing left to work out: apply the filter.
- `extent`: { from: 0, to: 980 }: the least and the greatest number that there are. No limit, any number can be entered.
- `label`: The element with the label, or the name, when none is shown.
- `focus()`: Goes into the field that was used last.
- `Calculator`: Its keys write into the field that was used last. After a result, or a click into a field, a digit begins a new number, and + − × ÷ go on with the one that is there.
- `Typing`: The same can be typed: 1200*1.2. =, Enter and leaving the field work it out; × and ÷ come before + and −. Numbers may be pasted with thousands, “1,200.50” or “1.200,50”.
- `calculate(text)`: The arithmetic alone: the result, or undefined, when the text is no sum of numbers.

## Types

```ts
class NumberRange {
    constructor(props?: NumberRangeProps);
    readonly value: OpenNumberRange | null;
    readonly problem: NumberRangeProblem | undefined;
    focus(): void;
}

interface NumberRangeProps {
    value?: OpenNumberRange | null;
    onChange?: (value: OpenNumberRange | null) => void;
    onProblem?: (problem: NumberRangeProblem | undefined) => void;
    onEnter?: () => void;
    extent?: { from: number; to: number; };
    label?: HTMLElement | string;
}

interface OpenNumberRange {
    from: number | null;
    to: number | null;
}

type NumberRangeProblem = "text" | "order";
```

## Examples

### In a filter

Click on 1 2 0 × 4 =, then into the second field

```html
<section class="pk-panel" style="width: 260px"><div class="pk-panel-body"></div></section>
<span class="result"></span>
```

```js
const result = root.querySelector(".result");
const range = new NumberRange({
    label: "Price",
    extent: { from: 0, to: 980 },
    onChange: (value) => (result.textContent = JSON.stringify(value)),
    onProblem: (problem) => (result.textContent = problem ?? ""),
});
root.querySelector(".pk-panel-body").append(range.mount());
```

### With one end

```html
<section class="pk-panel" style="width: 260px"><div class="pk-panel-body"></div></section>
```

```js
root.querySelector(".pk-panel-body").append(new NumberRange({ label: "Size", value: { from: 100, to: null } }).mount());
```
