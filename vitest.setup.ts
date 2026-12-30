// What the page of the tests, happy-dom, doesn't have: the top layer, and any layout. Something counts as shown while it is
// in the page.
if (typeof HTMLElement !== "undefined") {
    HTMLElement.prototype.showPopover ??= () => {};
    HTMLElement.prototype.hidePopover ??= () => {};
    Element.prototype.getClientRects = function () {
        return (this.isConnected ? [this.getBoundingClientRect()] : []) as unknown as DOMRectList;
    };
}
