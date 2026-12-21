# AshRealm-Reborn Online: story 1–30 balance (2026-12-21)
## Scope
Applied to main + Supabase. No player rows, completed quest claims, level curve, kill XP formula, class stats, passives, Solo, or oath rewards modified. First 9 rewards and wolf requirement unchanged. Quest 31–32 data unchanged; new players enter them at a lower level naturally. No new content or gold sources.

## Changes
- Mandatory kills through quest 30: 114 → 57. Dialogue wording and objectives updated. Chapter 3 JSON hot reload and embedded fallback verified identical.
- XP from quest 10–22 reduced to roughly 55% (rounded to tens); quests 23–30 keep existing reward XP. Actual replay: level 10 at quest 9, level 14 at quest 15, level 17 at quest 21, level 20 at quest 29/30, with 1,982 XP toward next level at quest 30. XP from quest rewards 10,950; required kills 4,842; total 15,792. This is 3.26× required-kill XP, not a measured wall-clock quest vs farm ratio.
- Golem HP/attack 350/11→320/10; spider 420/13→360/11; bear 500/15→420/13; leprechaun 580/17→480/14. Equal changes in catalog, embedded spawn/default and basic incoming attack fallback. Catalog trigger verified 90 active monsters across four types with matching max HP. No spawn count/level/drop rate changes. Special mob attacks were not changed.
- Move 100 gold each to quests 11, 15, 19 from quests 23, 25, 26, 28 (50 each) and 30 (100). Total gross through quest 30 remains 9,665; starter 50 recovery potions and five return scrolls; crafting materials untouched. Gold is still legacy client wallet, not a new authoritative server ledger. XP is server-awarded; future quests use updated values, old grants not clawed back. Existing active quests can complete on next matching kill if old count already exceeds new requirement.

## Results
All 40 combat objectives completed, zero deaths. Time only fighting/movement within spot, no city travel, no dialogue, no full browser gameplay. Independent tests start with full HP/MP, 50 potions and standardized gear after quest 7, no charges or oath; per-objective level fixed at entry level. Summed resource use is indicative, not a continuous player inventory simulation. Rolls vary. 
|Class|Completed|Seconds total|Potions total|Lowest end-of-objective HP (%)|
|---|---:|---:|---:|---:|
|mage|10/10|960|47|63.5|
|warrior|10/10|990|11|72.6|
|archer|10/10|950|26|61.8|
|necromancer|10/10|860|0|100|
Mage used 47 of the initial 50 in aggregate; travel healing and actual skill choice can affect results. Economy unchanged overall; no charge purchases assumed. No browser/mobile e2e or real-player mutation. 
## Progression replay
|Quest|Entry level|Exit level|Reward XP|Mob|Kills|Gold reward|Cumulative gold|
|---|---|---|---|---|---|---|---|
|1|1|1|40||0|40|40|
|2|1|2|60||0|60|100|
|3|2|2|80||0|300|400|
|4|2|3|100||0|60|460|
|5|3|5|150|wolf|10|150|610|
|6|5|6|160||0|100|710|
|7|6|7|180||0|100|810|
|8|7|8|200||0|100|910|
|9|8|10|510||0|150|1060|
|10|10|10|110||0|275|1335|
|11|10|11|190|bandit|5|465|1800|
|12|11|12|130||0|265|2065|
|13|12|13|230|spirit|4|405|2470|
|14|13|13|150||0|285|2755|
|15|13|14|260|golem|4|545|3300|
|16|14|14|180||0|305|3605|
|17|14|15|300|spider|4|485|4090|
|18|15|15|200||0|325|4415|
|19|15|16|330|bear|4|625|5040|
|20|16|16|220||0|345|5385|
|21|16|17|390|leprechaun|4|585|5970|
|22|17|17|350||0|425|6395|
|23|17|17|680||0|270|6665|
|24|17|18|760|spirit|8|480|7145|
|25|18|18|700||0|300|7445|
|26|18|19|720||0|310|7755|
|27|19|19|900|golem|7|560|8315|
|28|19|19|780||0|350|8665|
|29|19|20|1050|bear|7|650|9315|
|30|20|20|840||0|350|9665|
|31|20|21|1150|leprechaun|15|720|10385|
|32|21|21|1000||0|550|10935|
## Raw server results
|Class|Quest|Mob|Entry level|Kills|Seconds|HP %|MP %|Potions|
|---|---|---|---|---|---|---|---|---|
|mage|5|wolf|3|10/10|115|93.5|100.0|4|
|mage|11|bandit|10|5/5|60|94.2|100.0|2|
|mage|13|spirit|12|4/4|60|63.5|100.0|2|
|mage|15|golem|13|4/4|70|71.1|97.4|3|
|mage|17|spider|14|4/4|80|67.8|100.0|4|
|mage|19|bear|15|4/4|90|83.5|100.0|6|
|mage|21|leprechaun|16|4/4|100|63.9|100.0|7|
|mage|24|spirit|17|8/8|115|74.9|100.0|4|
|mage|27|golem|19|7/7|115|93.0|100.0|5|
|mage|29|bear|19|7/7|155|69.3|96.7|10|
|warrior|5|wolf|3|10/10|120|99.9|100.0|0|
|warrior|11|bandit|10|5/5|65|95.9|74.8|0|
|warrior|13|spirit|12|4/4|60|77.8|80.1|0|
|warrior|15|golem|13|4/4|70|96.1|94.3|1|
|warrior|17|spider|14|4/4|80|93.7|93.7|1|
|warrior|19|bear|15|4/4|90|95.3|94.5|2|
|warrior|21|leprechaun|16|4/4|105|72.6|88.3|2|
|warrior|24|spirit|17|8/8|120|94.3|96.0|1|
|warrior|27|golem|19|7/7|120|79.4|86.3|1|
|warrior|29|bear|19|7/7|160|79.2|89.7|3|
|archer|5|wolf|3|10/10|110|89.5|99.9|1|
|archer|11|bandit|10|5/5|60|67.2|72.1|0|
|archer|13|spirit|12|4/4|60|72.1|89.9|1|
|archer|15|golem|13|4/4|65|95.0|96.7|2|
|archer|17|spider|14|4/4|75|65.6|88.8|2|
|archer|19|bear|15|4/4|90|77.1|92.2|4|
|archer|21|leprechaun|16|4/4|105|72.1|92.3|5|
|archer|24|spirit|17|8/8|120|61.8|83.5|2|
|archer|27|golem|19|7/7|115|89.6|95.2|3|
|archer|29|bear|19|7/7|150|66.7|87.9|6|
|necromancer|5|wolf|3|10/10|95|100.0|100.0|0|
|necromancer|11|bandit|10|5/5|55|100.0|100.0|0|
|necromancer|13|spirit|12|4/4|55|100.0|100.0|0|
|necromancer|15|golem|13|4/4|65|100.0|100.0|0|
|necromancer|17|spider|14|4/4|70|100.0|100.0|0|
|necromancer|19|bear|15|4/4|85|100.0|100.0|0|
|necromancer|21|leprechaun|16|4/4|95|100.0|100.0|0|
|necromancer|24|spirit|17|8/8|105|100.0|100.0|0|
|necromancer|27|golem|19|7/7|100|100.0|100.0|0|
|necromancer|29|bear|19|7/7|135|100.0|100.0|0|

## Verification
39 inline/external script tags checked (non-empty inline scripts parsed). Refetched main: exact index content, embedded chapter 3 equals hot reload JSON, all 32 XP awards match deployed server function, class stat function unchanged. SQL tests are read-only. Reproduce using `tests/online_story_1_30_balance.sql` as database owner. Combat test may be slow; split by class if required.
