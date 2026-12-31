---
title: "Notification"
summary: "Tells the user at the top right that something has happened, without stopping them. It goes away by itself; an error stays."
---

# Notification

`import { notify, ShownNotification } from "@persephone-ui/core";`

## Rules

- For what happened somewhere the user isn't looking. What is wrong with a field is said at the field.
- Don't tell what one can see anyway: when a new row appears in the list, no notification is needed.
- One sentence. For an error: what didn't work, and what to do now.
- After something was deleted, an action “Undo” is better than a question before.
- An action is only an offer. When the user has to decide, take a dialog.
- Everything longer than a moment starts with a progress overlay or a busy button, not with a notification.

## Function, options and members

- `notify(text, { … })`: Shows it, and returns it with the members below.
- `tone`: “success”, “warning”, “danger” or “info”. With an icon and a colour. Without it: a plain message.
- `action`: { label, onClick }: a button, for example Undo. It closes the notification. name is written as data-name on the button.
- `stays`: Stays until it is closed. One with the tone danger does so by itself.
- `onClose`: Called after it closed for any reason.
- `update({ text, … })`: Changes it, and starts its time again.
- `close()`: Closes it.
- `How long`: success 2 seconds, others 5, with an action 8, and more for a long text, up to 10. Not while the mouse is on it.
- `How many`: Three at once. More errors wait, and a line below says how many.

## Types

```ts
function notify(text: string, options?: Omit<NotificationProps, "text">): ShownNotification;

class ShownNotification {
    constructor(props: NotificationProps);
    close(): void;
}

interface NotificationProps {
    text: string;
    tone?: Tone;
    action?: { label: string; onClick: () => void; name?: string | undefined; };
    stays?: boolean;
    onClose?: () => void;
}

type Tone = "success" | "warning" | "danger" | "info";
```

## Examples

### Tones

```html
<button class="pk-button">Success</button>
<button class="pk-button">Info</button>
<button class="pk-button">Warning</button>
<button class="pk-button">Error</button>
<button class="pk-button">Plain</button>
```

```js
const [success, info, warning, error, plain] = root.querySelectorAll("button");

success.onclick = () => notify("Saved", { tone: "success" });
info.onclick = () => notify("Version 5.1 is ready. It is installed with the next start.", { tone: "info" });
warning.onclick = () => notify("3 of 40 stations have sent no data today.", { tone: "warning" });
error.onclick = () => notify("stations.csv couldn't be saved.\nIt is open in another program. Close it there and save again.", { tone: "danger" });
plain.onclick = () => notify("Copied");
```

### With an action, and one that changes

```html
<button class="pk-button"><svg data-icon="delete"></svg>Delete row</button>
<button class="pk-button"><svg data-icon="upload"></svg>Publish</button>
```

```js
const [remove, publish] = root.querySelectorAll("button");

remove.onclick = () => {
    remove.disabled = true;
    notify("Row 12 deleted", { action: { label: "Undo", onClick: () => (remove.disabled = false) } });
};

publish.onclick = async () => {
    const note = notify("Publishing…", { stays: true });
    await new Promise((done) => setTimeout(done, 1500));
    note.update({ text: "Published", tone: "success", stays: false });
};
```
