# 5etools Monster + Fluff Schema Reference

Condensed cheat-sheet for generating valid 5etools-format JSON.
All field names are case-sensitive. Unknown fields are preserved on round-trip.

---

## Monster file: `bestiary-<src>.json`

Top-level shape: `{ "monster": [ Monster, ... ] }`

### Core fields (all monsters)

| Field | Type | Notes |
|---|---|---|
| `name` | string | **Required** |
| `source` | string | **Required** — short code e.g. `"XMM"`, `"HM"` |
| `page` | number | Optional — source book page |
| `size` | `SizeCode[]` | **Required** — see sizes below |
| `type` | string \| MonsterType | **Required** — e.g. `"humanoid"` or `{type:"fey",tags:["shapechanger"]}` |
| `alignment` | `AlignmentCode[]` | e.g. `["L","G"]`, `["C","E"]`, `["A"]` (any), `["N"]` (neutral) |
| `ac` | number \| `ACEntry[]` | e.g. `14` or `[{ac:14,from:["natural armor"]}]` |
| `hp` | `{average:number, formula:string}` | Both always required |
| `speed` | `SpeedObject` | See speeds below |
| `str/dex/con/int/wis/cha` | number | Integer 1–30 |
| `passive` | number | Passive Perception |
| `cr` | string | `"0"`, `"1/8"`, `"1/4"`, `"1/2"`, `"1"`…`"30"` |

### Sizes

`"T"` Tiny · `"S"` Small · `"M"` Medium · `"L"` Large · `"H"` Huge · `"G"` Gargantuan

### Alignment codes

`"L"` Lawful · `"N"` Neutral · `"C"` Chaotic · `"G"` Good · `"U"` Unaligned · `"E"` Evil · `"A"` Any · `"NX"` Non-chaotic · `"NY"` Non-evil

### Speed object

```json
{ "walk": 30, "fly": 60, "swim": 30, "burrow": 15, "climb": 30, "canHover": true }
```

`fly` can be `{ "number": 30, "condition": "(hover)" }`.
All values in feet. Omit keys that don't apply.

### Optional stat fields

| Field | Type | Notes |
|---|---|---|
| `save` | `{str?,dex?,con?,int?,wis?,cha?}` | Values are strings like `"+5"` |
| `skill` | `{"Perception":"+6", ...}` | Skill name → string modifier |
| `senses` | `string[]` | e.g. `["darkvision 60 ft.", "tremorsense 30 ft."]` |
| `languages` | string | Comma-separated list |

### Damage interactions

```json
"immune": ["fire", "poison"],
"immune": [{"immune":["fire"],"note":"while in water","cond":true}],
"resist": ["bludgeoning", "piercing", "slashing"],
"vulnerable": ["cold"],
"conditionImmune": ["charmed", "frightened"]
```

Each may be a plain string or an object with `{immune/resist/vulnerable, note?, cond?}`.

### Entry blocks (trait, action, bonus, reaction, legendary, mythic)

```json
"action": [
  { "name": "Multiattack", "entries": ["The creature makes two Claw attacks."] },
  { "name": "Claw", "entries": ["{@atk m} {@hit +5}, reach 5 ft. {@h}8 ({@damage 2d6+4}) Slashing damage."] }
]
```

`entries` is `string[]` — each string may contain `{@tag}` markup.

### Spellcasting

```json
"spellcasting": [{
  "name": "Spellcasting",
  "type": "spellcastingStatblock",
  "headerEntries": ["The creature is a 5th-level spellcaster. Its spellcasting ability is Wisdom (spell save {@dc 13}, {@hit +5} to hit with spell attacks):"],
  "ability": "wis",
  "will": ["{@spell Mage Hand|XPHB}", "{@spell Prestidigitation|XPHB}"],
  "daily": {
    "1": ["{@spell Darkness|XPHB}"],
    "1e": ["{@spell Charm Person|XPHB}"],
    "2": ["{@spell Mirror Image|XPHB}"],
    "3e": ["{@spell Detect Magic|XPHB}"]
  },
  "spells": {
    "0": { "spells": ["{@spell Fire Bolt|XPHB}", "{@spell Light|XPHB}"] },
    "1": { "spells": ["{@spell Burning Hands|XPHB}"], "slots": 4 },
    "2": { "spells": ["{@spell Scorching Ray|XPHB}"], "slots": 3 },
    "3": { "spells": ["{@spell Fireball|XPHB}"], "slots": 2 }
  }
}]
```

`daily` keys: `"1"`, `"1e"` (each), `"2"`, `"2e"`, `"3"`, `"3e"` — "e" = "each".

### Legendary / Mythic

```json
"legendaryHeader": ["<Name> can take 3 legendary actions, choosing from the options below..."],
"legendaryActions": 3,
"legendary": [
  { "name": "Detect", "entries": ["The creature makes a Wisdom ({@skill Perception}) check."] },
  { "name": "Strike (Costs 2 Actions)", "entries": ["{@atk m} {@hit +8}, reach 5 ft. {@h}14 ({@damage 2d8+5}) Bludgeoning damage."] }
],
"mythicHeader": ["..."],
"mythic": [ ... ],
"legendaryGroup": { "name": "Ancient Dragon", "source": "XMM" }
```

### _copy inheritance

```json
"_copy": {
  "name": "Goblin",
  "source": "XMM",
  "_mod": {
    "name": { "mode": "replace", "replace": "Elite Goblin" },
    "hp": { "mode": "replace", "replace": { "average": 21, "formula": "6d6" } },
    "trait": { "mode": "appendArr", "items": [{ "name": "Cunning Action", "entries": ["..."] }] }
  }
}
```

### Misc optional fields

```json
"environment": ["forest", "underdark"],
"treasure": ["individual", "hoard"],
"hasToken": true,
"hasFluff": true,
"hasFluffImages": true,
"isNpc": true,
"familiar": false
```

---

## Fluff file: `fluff-bestiary-<src>.json`

Top-level shape: `{ "monsterFluff": [ MonsterFluff, ... ] }`

### MonsterFluff fields

| Field | Type | Notes |
|---|---|---|
| `name` | string | **Required** — must match monster name exactly |
| `source` | string | **Required** — must match monster source |
| `entries` | `EntryType[]` | Narrative content (see entry types below) |
| `images` | `FluffImage[]` | Art / token images |
| `_copy` | FluffCopyBlock | Optional inheritance |

### Entry types

**String** (most common):
```json
"A shadowy figure lurks in the dim corners of haunted ruins."
```

**Section**:
```json
{ "type": "section", "name": "Ecology", "entries": ["Paragraph one.", "Paragraph two."] }
```

**List**:
```json
{ "type": "list", "items": ["Item one", "Item two"] }
```

**Table**:
```json
{
  "type": "table",
  "caption": "Random Features",
  "colLabels": ["d6", "Feature"],
  "colStyles": ["col-2 text-center", "col-10"],
  "rows": [["1", "Glowing eyes"], ["2", "Cloven hooves"]]
}
```

**Inset**:
```json
{ "type": "inset", "name": "Read-Aloud", "entries": ["As you enter, you see..."] }
```

**Quote**:
```json
{ "type": "quote", "entries": ["Never trust a smiling goblin."], "by": "Elminster" }
```

### Images

```json
{ "type": "image", "href": { "type": "internal", "path": "Bestiary/img/memory-thief.webp" }, "title": "Memory Thief", "credit": "Artist Name" }
{ "type": "image", "href": { "type": "external", "url": "https://example.com/img.png" } }
```

---

## CR to XP (reference)

| CR | XP | CR | XP |
|---|---|---|---|
| 0 | 10 | 5 | 1,800 |
| 1/8 | 25 | 6 | 2,300 |
| 1/4 | 50 | 7 | 2,900 |
| 1/2 | 100 | 8 | 3,900 |
| 1 | 200 | 9 | 5,000 |
| 2 | 450 | 10 | 5,900 |
| 3 | 700 | 11 | 7,200 |
| 4 | 1,100 | 12 | 8,400 |

## Typical stat targets by CR

| CR | AC | HP | Attack Bonus | DC | Damage/Round |
|---|---|---|---|---|---|
| 1/4 | 13 | 13-24 | +3 | 11 | 5-8 |
| 1/2 | 13 | 25-49 | +3 | 11 | 9-14 |
| 1 | 13 | 50-70 | +3 | 11 | 15-20 |
| 2 | 13 | 71-85 | +3 | 11 | 21-26 |
| 3 | 13 | 86-100 | +4 | 12 | 27-32 |
| 4 | 14 | 101-115 | +5 | 12 | 33-38 |
| 5 | 15 | 116-130 | +6 | 14 | 39-44 |
| 6 | 15 | 131-145 | +6 | 14 | 45-50 |
| 7 | 15 | 146-160 | +6 | 15 | 51-56 |
| 8 | 16 | 161-175 | +7 | 15 | 57-62 |
| 10 | 17 | 191-205 | +7 | 16 | 68-73 |
| 12 | 17 | 221-235 | +7 | 17 | 84-89 |
| 15 | 18 | 266-280 | +8 | 18 | 105-110 |
| 20 | 19 | 391-405 | +8 | 18 | 142-147 |
