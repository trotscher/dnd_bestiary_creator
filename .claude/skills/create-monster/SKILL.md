# Skill: create-monster

Generate a valid 5etools-compatible monster + fluff JSON entry from a natural-language description and write it (or print it) so it can be immediately edited in the D&D Bestiary Creator Obsidian plugin.

## Invocation

```
create a <description>          # default: --write mode
create a <description> --print  # print JSON to console only
```

## Behavior

### 1. Gather context (minimal questions)

If the description is concrete (includes CR, role, type), skip straight to generation.
Otherwise ask **at most 2 questions**:

- CR target (number or fraction)
- Primary role (skirmisher, artillery, controller, brute, support, leader, solo boss)

If the user doesn't answer, choose sensible defaults (CR ¼ humanoid skirmisher).

### 2. Read reference files

Before generating, read both reference files:

```
.claude/skills/create-monster/reference/schema.md
.claude/skills/create-monster/reference/tag-cheatsheet.md
```

Use them to ensure field shapes and `{@tag}` usage are exactly correct.

### 3. Determine source + folder

Look for `plugin/.bestiary-config.json` and read `defaultSource` + `bestiaryFolder` from it.
If not present, use `HM` as source and `Bestiary` as the folder (relative to the vault root;
for this skill, treat the repo root as the vault root during development).

### 4. Generate JSON

Produce two JSON objects:

#### Monster entry

Required fields: `name`, `source`, `size`, `type`, `alignment`, `ac`, `hp`, `speed`,
six ability scores, `passive`, `cr`.

Optional but include if appropriate: `save`, `skill`, `senses`, `languages`,
`immune`, `resist`, `conditionImmune`, `trait`, `action`, `bonus`, `reaction`,
`legendary`, `legendaryHeader`, `spellcasting`, `environment`.

Rules:
- `size` is an array of single-letter codes: `["M"]`
- `type` is a string (or object with `type` + `tags` for subtypes)
- `alignment` is an array of letter codes: `["L","G"]` for lawful good
- `ac` is a number or `[{ac: N, from: ["natural armor"]}]`
- `hp` always has both `average` (number) and `formula` (string e.g. `"5d8+10"`)
- `cr` is a string: `"1/4"`, `"2"`, `"17"`
- Every attack in `action` entries MUST include `{@atk m}` or `{@atk r}` or `{@atkr m,r}`, `{@hit N}`, `{@h}`, and `{@damage XdY+Z}`
- All `{@spell Name|SOURCE}` must include the source book abbreviation
- Damage types: Acid, Bludgeoning, Cold, Fire, Force, Lightning, Necrotic, Piercing,
  Poison, Psychic, Radiant, Slashing, Thunder (capitalize)
- Conditions: blinded, charmed, deafened, exhaustion, frightened, grappled,
  incapacitated, invisible, paralyzed, petrified, poisoned, prone, restrained,
  stunned, unconscious (lowercase)

#### Fluff entry

Required: `name`, `source`.
Optional: `entries` (narrative description as array of strings or entry objects),
`images` (array of image objects).

Include 2–4 paragraphs of flavour text appropriate to the creature's nature.

### 5. Internal validation

Before outputting, verify:
- `name` and `source` are non-empty strings
- `cr` is in the set: `"0"`, `"1/8"`, `"1/4"`, `"1/2"`, `"1"`…`"30"`
- `hp.average` and `hp.formula` are both present
- All ability scores are integers 1–30
- Every attack line has the four required tags
- No `{@spell}` tag is missing its source pipe

If validation fails, fix and regenerate rather than outputting broken JSON.

### 6. Output

#### `--write` mode (default)

1. Read the existing bestiary file at `<bestiaryFolder>/bestiary-<src>.json`.
   If it doesn't exist, start with `{ "monster": [] }`.
2. Append (or replace by name) the new monster entry.
3. Write back atomically.
4. Do the same for `<bestiaryFolder>/fluff-bestiary-<src>.json`.
5. Tell the user: "Monster '<name>' written to bestiary-<src>.json. Run **Reload bestiary** in the plugin to see it."

#### `--print` mode

Print the monster and fluff as two fenced JSON blocks:

````json
// monster entry
{ ... }
````

````json
// fluff entry
{ ... }
````

Then say: "Paste the monster JSON into the plugin's Import modal (Clone mode) to add it to your bestiary."

## Example generation (CR 3 fey trickster)

Given "a CR 3 fey trickster who steals memories":

```json
{
  "name": "Memory Thief",
  "source": "HM",
  "size": ["M"],
  "type": { "type": "fey", "tags": ["shapechanger"] },
  "alignment": ["C", "N"],
  "ac": [{ "ac": 13, "from": ["natural armor"] }],
  "hp": { "average": 45, "formula": "10d8" },
  "speed": { "walk": 30, "fly": 30 },
  "str": 10, "dex": 16, "con": 11, "int": 14, "wis": 12, "cha": 18,
  "save": { "cha": "+6", "wis": "+3" },
  "skill": { "Deception": "+8", "Perception": "+3", "Stealth": "+5" },
  "senses": ["darkvision 60 ft."],
  "passive": 13,
  "languages": "Common, Elvish, Sylvan",
  "cr": "3",
  "immune": ["charmed"],
  "trait": [
    {
      "name": "Fey Ancestry",
      "entries": ["The memory thief has advantage on saving throws against being {@condition charmed}, and magic can't put it to sleep."]
    },
    {
      "name": "Innate Spellcasting",
      "entries": ["The memory thief's spellcasting ability is Charisma (spell save {@dc 14}). It can innately cast the following spells, requiring no material components:"]
    }
  ],
  "action": [
    {
      "name": "Multiattack",
      "entries": ["The memory thief makes two Psychic Touch attacks."]
    },
    {
      "name": "Psychic Touch",
      "entries": ["{@atk m} {@hit +5}, reach 5 ft. {@h}9 ({@damage 2d8}) Psychic damage, and the target must succeed on a DC 14 Intelligence saving throw or lose one memory (DM's choice) until it finishes a long rest."]
    }
  ],
  "spellcasting": [
    {
      "name": "Innate Spellcasting",
      "type": "spellcastingStatblock",
      "headerEntries": ["The memory thief's spellcasting ability is Charisma (spell save {@dc 14}):"],
      "ability": "cha",
      "will": ["{@spell Disguise Self|XPHB}", "{@spell Silent Image|XPHB}"],
      "daily": { "1e": ["{@spell Charm Person|XPHB}", "{@spell Hypnotic Pattern|XPHB}"] }
    }
  ],
  "environment": ["forest", "feywild"],
  "hasFluff": true
}
```
