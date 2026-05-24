# D&D Bestiary Creator

An Obsidian plugin + Claude Code skill for authoring homebrew D&D 5.5e (One D&D) monsters in [5etools](https://5e.tools)-compatible JSON format.

## What's in here

```
dnd_bestiary_creator/
├── plugin/          ← The Obsidian plugin
└── .claude/
    └── skills/
        └── create-monster/   ← Claude Code skill for generating monsters
```

---

## Plugin

### Features

- **Bestiary List View** — sidebar listing all monsters, searchable and filterable by CR and type
- **Monster Editor** — tabbed editor with View/Edit mode toggle covering all 5etools fields:
  - Overview (name, source, size, type, alignment, CR, environment)
  - Defenses (AC, HP, speed, immunities, resistances, vulnerabilities)
  - Stats (ability scores, saves, skills, senses, languages)
  - Actions (traits, actions, bonus actions, reactions — with tag toolbar + Attack Builder)
  - Spellcasting (full spellcasting block editor)
  - Legendary (legendary/mythic actions, lair group)
  - Fluff (narrative entries + images)
  - Raw JSON (read-only pretty-printed JSON with copy button)
- **Tag Toolbar** — one-click insertion of `{@damage}`, `{@hit}`, `{@atk}`, `{@condition}` etc. into the focused textarea
- **Attack Builder** — modal that generates complete 5etools-formatted attack strings
- **Import** — paste any 5etools monster JSON; choose Clone or `_copy` reference mode
- **Unknown-field preservation** — any fields the editor doesn't know about survive round-trips unchanged
- **Validation** — blocks save on missing required fields; unknown fields never error

### Data format

Monsters are stored in pairs of files inside your configured bestiary folder:

- `bestiary-<src>.json` → `{ "monster": [ ... ] }`
- `fluff-bestiary-<src>.json` → `{ "monsterFluff": [ ... ] }`

These are directly compatible with 5etools, Plutonium, and any other renderer that consumes the 5etools data format.

### Install (development)

1. **Clone** this repo.

2. **Install dependencies and build:**

   ```sh
   cd plugin
   npm install
   npm run dev
   ```

   This starts esbuild in watch mode, rebuilding `plugin/main.js` on every save.

3. **Symlink into your vault:**

   ```sh
   # Windows (run as Administrator or with Developer Mode enabled)
   mklink /D "C:\path\to\vault\.obsidian\plugins\dnd-bestiary-creator" "C:\path\to\dnd_bestiary_creator\plugin"

   # macOS / Linux
   ln -s /path/to/dnd_bestiary_creator/plugin /path/to/vault/.obsidian/plugins/dnd-bestiary-creator
   ```

4. Open Obsidian → **Settings → Community plugins → Installed plugins** → enable **D&D Bestiary Creator**.

5. Go to **Settings → D&D Bestiary Creator**:
   - Set **Bestiary folder** (e.g. `Bestiary`)
   - Set **Default source** (e.g. `HM` for Homebrew)

6. Click the open-book ribbon icon or run **Bestiary: Open bestiary list** from the command palette.

### Build for release

```sh
cd plugin
npm run build
```

This runs TypeScript type-checking then bundles to `plugin/main.js` (no sourcemaps).

### Settings

| Setting | Default | Description |
|---|---|---|
| Bestiary folder | `Bestiary` | Vault-relative folder for JSON files |
| Default source | `HM` | Short source code for new monsters |
| Image folder | `Bestiary/img` | Folder for fluff images |

---

## Claude Code Skill: `create-monster`

Generate a valid monster + fluff JSON entry from a description.

### Usage (inside Claude Code in this repo)

```
create a CR 5 undead necromancer who raises skeletons from graveyard soil
create a tiny fey prankster, CR 1/2                    --print
create a gargantuan sea serpent boss, CR 17
```

Add `--print` to preview the JSON in the console without writing files.

### What it does

1. Asks at most 2 clarifying questions if the description is vague (CR, role)
2. Reads the schema and tag cheat-sheet from `reference/`
3. Generates a valid `Monster` + `MonsterFluff` JSON pair
4. Validates internally (required fields, CR token, attack line tags, spell source refs)
5. Either **writes** to `Bestiary/bestiary-<src>.json` + `fluff-bestiary-<src>.json`,  
   or **prints** the JSON for you to paste into the plugin's Import modal

### Source config

The skill reads `plugin/.bestiary-config.json` for `defaultSource` and `bestiaryFolder`.
Create this file to avoid being asked every time:

```json
{
  "defaultSource": "HM",
  "bestiaryFolder": "path/to/vault/Bestiary"
}
```

---

## Verification checklist

1. `cd plugin && npm install && npm run dev` — builds without errors
2. Plugin loads in Obsidian, settings tab shows all three fields
3. **New monster** → fill fields → Save → check `Bestiary/bestiary-hm.json`
4. Hand-add `"customNote":"test"` to the JSON, reload plugin, re-save — `customNote` survives
5. **Import** → paste 5etools JSON → Clone → monster appears in list
6. **Import** → `_copy` mode → stub appears with `_copy` field
7. View/Edit mode toggle locks all fields in View mode
8. Tag toolbar: focus an action textarea → click `{@damage}` → tag inserted at cursor
9. Attack Builder modal → fill form → Insert → full attack string appears in textarea
10. Claude Code skill: ask for a monster → JSON written to bestiary file → plugin reload shows it

---

## Compatibility

- Obsidian ≥ 1.4.0
- Desktop only (`isDesktopOnly: true`)
- 5etools schema version: compatible with XMM (2025 Monster Manual) data shape
