# 5etools {@tag} Cheat Sheet

All `{@tag}` expressions are stored as raw strings in JSON and expanded by 5etools renderers.
Use them inside `entries` strings for traits, actions, reactions, spellcasting text, and fluff.

---

## Attack & damage tags (most common)

| Tag | Example | Output |
|---|---|---|
| `{@atk m}` | `{@atk m}` | *Melee Attack:* |
| `{@atk r}` | `{@atk r}` | *Ranged Attack:* |
| `{@atkr m,r}` | `{@atkr m,r}` | *Melee or Ranged Attack:* |
| `{@hit N}` | `{@hit +5}` | +5 (bold) |
| `{@h}` | `{@h}` | *Hit:* |
| `{@damage XdY+Z}` | `{@damage 2d8+4}` | 2d8+4 (hoverable) |
| `{@dc N}` | `{@dc 15}` | DC 15 |
| `{@recharge N}` | `{@recharge 5}` | (Recharge 5–6) |
| `{@recharge}` | `{@recharge}` | (Recharge 6) |

### Complete attack line template

```
{@atk m} {@hit +5}, reach 5 ft. {@h}9 ({@damage 2d8}) Slashing damage.
{@atk r} {@hit +7}, range 60/240 ft. {@h}14 ({@damage 2d12}) Piercing damage.
{@atkr m,r} {@hit +6}, reach 5 ft. or range 30/90 ft. {@h}11 ({@damage 2d6+4}) Piercing damage.
```

---

## Reference tags

| Tag | Example | Output |
|---|---|---|
| `{@spell Name\|SRC}` | `{@spell Fireball\|XPHB}` | Fireball (linked) |
| `{@condition name}` | `{@condition prone}` | prone (linked) |
| `{@creature Name\|SRC}` | `{@creature Goblin\|XMM}` | Goblin (linked) |
| `{@item Name\|SRC}` | `{@item Longsword\|XDMG}` | Longsword (linked) |
| `{@variantrule Name\|SRC}` | `{@variantrule Speed\|XPHB}` | Speed (linked) |
| `{@skill Name}` | `{@skill Perception}` | Perception (linked) |
| `{@sense name}` | `{@sense darkvision}` | darkvision (linked) |
| `{@action name}` | `{@action Dash}` | Dash (linked) |

### Common source abbreviations

`XPHB` — Player's Handbook 2024  
`XDMG` — Dungeon Master's Guide 2024  
`XMM` — Monster Manual 2025  
`MM` — Monster Manual 2014  
`PHB` — Player's Handbook 2014  

---

## Formatting tags

| Tag | Example | Output |
|---|---|---|
| `{@b text}` | `{@b Multiattack.}` | **Multiattack.** |
| `{@i text}` | `{@i See above.}` | *See above.* |
| `{@s text}` | `{@s deprecated}` | ~~deprecated~~ |
| `{@u text}` | `{@u important}` | <u>important</u> |
| `{@note text}` | `{@note DM note}` | *(note)* |

---

## Dice tags

| Tag | Example | Output |
|---|---|---|
| `{@dice XdY}` | `{@dice 1d20}` | rollable 1d20 |
| `{@damage XdY+Z}` | `{@damage 3d6+2}` | rollable damage |
| `{@d20 N}` | `{@d20 +5}` | rollable d20+5 |

---

## Miscellaneous

| Tag | Example | Output |
|---|---|---|
| `{@hit +N}` | `{@hit +7}` | +7 (attack bonus) |
| `{@chance N}` | `{@chance 50}` | 50% |
| `{@coinflip}` | `{@coinflip}` | rollable coin flip |
| `{@scaledice ...}` | complex | scaled damage (cantrips) |
| `{@scaledamage ...}` | complex | scaled damage (upcasting) |

---

## Common condition names (lowercase)

blinded · charmed · deafened · exhaustion · frightened · grappled · incapacitated ·
invisible · paralyzed · petrified · poisoned · prone · restrained · stunned · unconscious

## Common damage types (capitalize)

Acid · Bludgeoning · Cold · Fire · Force · Lightning · Necrotic ·
Piercing · Poison · Psychic · Radiant · Slashing · Thunder

---

## Attack line validation checklist

Before finalizing any action/legendary entry that is an attack, verify:

- [ ] Starts with `{@atk m}`, `{@atk r}`, or `{@atkr m,r}` (or `{@atkr m}` for melee-only atkr)
- [ ] Has `{@hit +N}` with the sign
- [ ] Has a reach or range: `reach 5 ft.` or `range 60/240 ft.`
- [ ] Has `{@h}` before the hit description
- [ ] Has `{@damage XdY+Z}` inside the damage expression
- [ ] Ends with the damage type (Capitalized) and "damage."
- [ ] Any DC is expressed as `DC N` written out AND `{@dc N}` (or just `{@dc N}`)
- [ ] All spell references include source: `{@spell Name|SRC}`
