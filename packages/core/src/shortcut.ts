/**
 * Whether a key press is Ctrl (on a Mac also Cmd) and this letter, without Alt and Shift. On a keyboard that writes other letters,
 * such as a Ukrainian or Greek one, the key counts that has the letter on an English keyboard.
 */
export function isCtrlKey(event: KeyboardEvent, letter: string): boolean {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return false;
    return /^[a-z]$/i.test(event.key) ? event.key.toLowerCase() === letter : event.code === `Key${letter.toUpperCase()}`;
}
