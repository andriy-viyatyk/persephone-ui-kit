# Boards and Persephone

How the kit gets into boards and into Persephone. Decided with the user on 2026-12-31. Tested so far: only the board build, in Edge.

```
persephone-ui-kit (own repository) ── later, stable versions ──► npm
        │ git submodule, pinned commit
        ▼
persephone/ui-kit
        ├─ source ─────────► bundled into Persephone's own UI
        └─ board build ────► assets/ui-kit/ ── copied into each board ──► <board>/lib/ui-kit/
```

## The rules

- **A board has its own copy.** It never loads the kit from Persephone, so a new Persephone, or a breaking change of the kit, can't break a
  board that works. Many boards also run in the VS Code extension "Persephone Boards", which loads files only from the folder of the board.
- **A copy is changed only when somebody asks for it**, never by an update of Persephone.
- **Files of the board build import each other with relative paths**, so a board needs no import map:
  `import { Select } from "./lib/ui-kit/core.js"`.
- **`VERSION.txt` lies beside the files**: version, exact commit, licenses of what is in them. Who changes an old board either updates its kit
  first, or reads the pages for agents at that commit on GitHub, because those of the installed Persephone may be newer.
- **The changelog marks breaking changes**, so that an agent can update a board.
- **Persephone doesn't load the files for boards.** It bundles its own UI from the source of the kit. Its code is in the archive that Electron
  checks, and `assets` isn't; its window has full access to Node. One shared copy would save less than 1 MB of 235.
- **Persephone uses only the names of the packages**, never a path into the kit, and the kit knows nothing of Persephone. So Persephone could
  take the packages from npm without a change of its code.

## Steps

- [x] **1. The board build**, here: minified files with relative imports, stylesheets, `VERSION.txt`, licenses, and the changelog. The pages for
      agents say how a board uses them.
- [ ] **2. A trial:** a copy of the board Agent Chat with these files, in Persephone. In VS Code another, simpler board: only boards that need
      nothing special of Persephone run there, and Agent Chat needs its services.
- [x] **3. The repository is public**, since 2026-12-31. Files and history were searched for private data first.
- [ ] **4. Persephone:** the submodule, the build into `assets/ui-kit/`, a call that copies packages into a board and updates them, the template
      for new boards, the guide for agents "build a board in the style of Persephone".
- [ ] **5. Persephone's own components**, one by one, behind its `uikit` views.
- [ ] **6. npm**, when the interfaces have settled; then the old packages `av-grid` and `av-render-grid` are deprecated.

## To know for the steps

- A new board gets `core` and `render-grid`, which `core` needs: about 370 KB with the stylesheet. `av-grid` (210 KB) and `markdown-viewer`
  (300 KB) are added when they are needed. Not everything at first, because agents forget to delete what they don't use.
- The commit of the kit is pushed before Persephone's pointer to it. Persephone's builds on GitHub have to fetch submodules
  (`publish.yml`, `linux-ci.yml`, `linux-distros.yml`), and `publish.yml` uses Node 20, while the kit asks for 24.
- Persephone's TypeScript isn't strict and the kit's is. Check first whether Persephone can compile the source, or has to use the types that
  the kit builds.
- Persephone's lint, its document checks and the watcher of its dev server have to leave the submodule out where they don't belong.
- Agent Chat has a policy of its own in `index.html` (`style-src 'self'`): the kit may not need inline `<style>` there.
