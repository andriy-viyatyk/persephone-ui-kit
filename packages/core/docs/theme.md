---
title: "Theme"
summary: "All variables of the kit: surfaces, text, controls, meaning, sizes, corners, distances."
---

# Theme

Colours come from the theme of Persephone and change with it, while the page is open; the kit needs nothing for that. A page that stands alone has Persephone's default theme.

- Use `--pk-*` in your CSS, by what it means and not by what it looks like today. `--p-*` are the colours of Persephone, from which these are made.
- For another tint mix it: `color-mix(in srgb, var(--pk-warning) 15%, transparent)`.
- Variables of your own get a prefix of your own, not `pk-`. What begins with `--_pk-` belongs to the kit alone: don't set or read it.
- Nothing may depend on whether the theme is dark. Look at your page in a dark and in a light one.
- Text on `--pk-accent` is `--pk-accent-text`, on `--pk-selected` `--pk-selected-text`.

## Surfaces

- `--pk-page`: the ground that panels lie on
- `--pk-surface`: panels
- `--pk-surface-raised`: what lies above a panel: menus, popovers, dialogs
- `--pk-veil`: over what can't be used while something is running
- `--pk-border`: edge of a panel and of a field
- `--pk-divider`: line inside a panel
- `--pk-shadow`: below what lies above a panel

## Text

- `--pk-text`: normal text
- `--pk-text-strong`: titles, values that stand out
- `--pk-text-muted`: labels, hints, icons at rest

## Controls

- `--pk-control`: button at rest
- `--pk-control-hover`: under the mouse
- `--pk-control-active`: while pressed
- `--pk-field`: inside of an input
- `--pk-field-border-hover`: edge of an input under the mouse
- `--pk-mark-border`: edge of a checkbox, radio button and switch
- `--pk-scrollbar`: scrollbar, on whatever lies behind it

## Meaning

- `--pk-accent`: the main action, what is switched on
- `--pk-accent-hover`: the main action under the mouse
- `--pk-accent-active`: the main action while pressed
- `--pk-accent-text`: text on the accent
- `--pk-accent-edge`: edge of a small thing in the accent, so that it is seen on a selected row
- `--pk-selected`: selected item of a list that has the keyboard
- `--pk-selected-text`: text on it
- `--pk-selected-rest`: selected item while the keyboard is somewhere else
- `--pk-focus`: ring around what has the keyboard
- `--pk-danger`: errors, actions that delete
- `--pk-danger-tint`: ground of a danger button under the mouse
- `--pk-success`: it worked, it runs
- `--pk-warning`: look at it, but it isn't an error
- `--pk-info`: something new

## Text sizes

- `--pk-font`: font of all text: that of Persephone, in which all letters are equally wide
- `--pk-font-size` (14px): controls and normal text
- `--pk-font-size-small` (12px): small controls, labels, hints; nothing is smaller
- `--pk-font-size-large` (16px): title of a page or a dialog

## Heights and icons

- `--pk-height` (26px): controls
- `--pk-height-small` (24px): controls in a dense toolbar or a list
- `--pk-height-compact` (22px): rows of a compact list or tree, such as many files
- `--pk-height-large` (32px): the one main action of a page or a dialog
- `--pk-height-bar` (38px): header of a panel, toolbar
- `--pk-icon` (16px): icons in controls
- `--pk-mark` (16px): checkbox and radio button
- `--pk-tag` (20px): height of a tag

## Corners

- `--pk-radius-panel` (10px): panels, and what lies above them
- `--pk-radius-control` (7px): controls, tooltips
- `--pk-radius-small` (6px): small controls, items of a list or a menu
- `--pk-radius-mark` (4px): checkbox

## Distances

- `--pk-gap-panels` (6px): between panels, and around them
- `--pk-page-padding`: around the panels of a page; a host that leaves this room itself sets --p-page-padding to 0px
- `--pk-gap` (6px): between controls
- `--pk-gap-small` (4px): between things that belong together
- `--pk-padding` (12px): inside a panel
- `--pk-transition`: change of colour under the mouse

For a canvas read them when you draw: `getComputedStyle(element).color` of an element that has the colour, because many are calculated.
