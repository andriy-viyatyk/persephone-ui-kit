import type { Story } from "@persephone-ui/core/stories";

export const findBar: Story = {
    id: "find-bar",
    name: "Find bar",
    summary: "Finds a text in a part of the page, says how often it is there, and goes from one place to the next: in a report, a document, a chat.",
    rules: [
        "Put it beside the element that is scrolled, into the same container: it lies in the upper right corner of that container, above the content.",
        "Closed, it isn’t seen. Open it with a button in the header, icon search, and give shortcuts: document when Ctrl+F should mean this content.",
        "target is what is searched. For a chat it is the element with all messages, not one message.",
        "It marks places without changing the content, and searches again when the content changes, also while a text is arriving. The place that the user is at stays.",
        "Not for a list, a tree or a grid: only the rows in view are in the page. They have a search of their own.",
        "What is hidden isn’t found, except in a closed <details>, which is opened. What stands in inputs isn’t found either.",
    ],
    exports: ["FindBar", "FindBarProps"],
    apiTitle: "Options and members",
    api: [
        { name: "target", description: "The element that is searched. Around it, and in it, everything is scrolled that has to be." },
        { name: "shortcuts", description: "document: Ctrl+F anywhere on the page opens it, and F3 goes on. Or an element, which then needs tabindex=“-1” and gets the keys only while the focus is in it." },
        { name: "open(text?)", description: "Shows it. Without a text it takes what is selected in the content, or its last text." },
        { name: "close(), isOpen", description: "Hides it and all marks; the focus goes back to where it was." },
        { name: "focus()", description: "Goes back into its field while it is open. open() does that too, and searches anew." },
        { name: "next(), previous()", description: "Goes to the next place or the one before it. After the last one comes the first." },
        { name: "find(text)", description: "Looks for another text, as if the user had typed it. While the bar is closed, it only remembers the text." },
        { name: "text, count, place", description: "What the user looks for, how often it was found, and at which of the places the user is, from 0; -1 when there is none." },
        { name: "update({ … }), dispose()", description: "Changes the options that are given; ends it." },
        { name: "What is found", description: "The words as they stand there one after another, in capital or small letters, also when a part of them is bold or a link, but not from one paragraph into the next." },
        { name: "Keys", description: "In the field Enter and F3 go on, with Shift back; Escape closes it." },
        { name: ".pk-find-bar-previous, .pk-find-bar-next, .pk-find-bar-close, .pk-find-bar-count", description: "Its parts, for CSS and tests; the field is .pk-input." },
        { name: "::highlight(pk-found), ::highlight(pk-found-current)", description: "The colours of the places, for CSS." },
    ],
    examples: [
        {
            title: "A report",
            note: "Press the button, or Ctrl+F",
            layout: "page",
            html: `
<section class="pk-panel" style="height: 320px">
    <header class="pk-panel-header">
        <h3 class="pk-panel-title">Weather of the year</h3>
        <button class="pk-icon-button pk-push find" title="Find" aria-label="Find"><svg data-icon="search"></svg></button>
    </header>
    <div style="display: flex; flex: 1; min-height: 0">
        <div class="pk-panel-body report" style="flex: 1; line-height: 1.5"></div>
    </div>
</section>`,
            script: `
const report = root.querySelector(".report");
const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
for (const [index, month] of months.entries()) {
    const part = document.createElement("div");
    part.innerHTML = "<h3></h3><p>The station at the <b>harbour</b> answered on all days. The one on the castle hill was repaired in the second week.</p>" +
        "<details><summary>Notes</summary><p>Wind from the north-west, and storm in the harbour.</p></details>";
    part.firstChild.textContent = month;
    report.append(part);
}

const bar = new FindBar({ target: report, shortcuts: document });
report.after(bar.mount());
root.querySelector(".find").onclick = () => bar.open();`,
        },
    ],
};
