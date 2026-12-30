import { themes, type Theme } from "./themes.js";

export { themes };

const storageKey = "persephone-ui-kit.theme";

/** Sets the variables on the root element, as Persephone does. Returns the theme. */
export function applyTheme(id: string): Theme {
    const theme = themes.find((item) => item.id === id) ?? themes[0]!;
    const { style } = document.documentElement;
    for (const [name, value] of Object.entries(theme.vars)) style.setProperty(name, value);
    style.colorScheme = theme.isDark ? "dark" : "light";
    localStorage.setItem(storageKey, theme.id);
    return theme;
}

/** `?theme=monokai` in the address, or the theme of the last visit. */
export function savedTheme(): string {
    return new URLSearchParams(location.search).get("theme") ?? localStorage.getItem(storageKey) ?? "";
}
