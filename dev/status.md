# Status

Read this first. It says where the work stands today; keep it to one screen.

**Updated:** 2027-01-01

## In progress

**npm, step 5.** The six packages are on npm since 2027-01-01, version 0.1.0, published by hand; how the next ones get there: [`docs/releasing.md`](../docs/releasing.md).
Missing: the trusted publisher of each package on npmjs.com, and the first version that the workflow publishes. That one leaves `dist/.tsbuildinfo` out. Then `av-grid` and
`av-render-grid` are deprecated.

Persephone draws all of its UI with the kit since 2027-01-01 (`EPIC-293` and `EPIC-294` there), and its own components are gone. Both reviews of the move are repaired.
What is missing in the kit goes through [`docs/principles.md`](../docs/principles.md) first, as before.

## Waiting for the user

- Whether the header over a column of numbers should stand at the right, above them. Now it is at the left; it would change all grids of Persephone.
- Whether `paths` of the path input should also be a function that brings one folder at a time, for real folders.
- Whether whole months to choose from (a year as twelve tiles) are wanted in the calendars.

## Next

The kit is in Persephone for its own UI and for boards. Open is step 5, npm, when the interfaces have settled: [`tasks/boards-and-persephone.md`](tasks/boards-and-persephone.md).
Rewriting the other 28 boards is a later plan (user, 2027-01-01).
