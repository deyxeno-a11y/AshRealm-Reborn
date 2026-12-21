# Online balance 1–20 — 2026-12-21

Scope: main and Supabase Online exclusively. Solo unchanged. No player accounts were played or modified, no rewards granted. Tests call the deployed internal simulation routines and copy live monster catalog/spawn coordinates. They are not browser/e2e runs and the trial is not a production offline-reward engine.

## Reproduction
Run `tests/online_balance_1_20.sql` as database owner in SQL editor. Random crits/misses/procs vary. 80 class-level cases, 120 s each before and after; fixed build with all level points in strength (warrior), agility (archer), intellect (mage/necro), starter then two additional early skills, equal traveler equipment starting lvl5, 50 recovery potions, no charges, immediate target respawn for continuous target DPS. For story scenarios seven combat objectives at their calculated entry levels, real population and respawn, 30m, 60s each, equipment from lvl7. In oath trial (lvl20) assume stage I unlocked and 100 charges; no rewards II–IV altered. Enemy defense/evasion from live catalog. HP/MP are end-of-window average across scenarios, not minimum. Expected materials = kills × drop chance × 10; not actual awarded loot.

## Changes
- Archer gains 0.35% physical damage per agility point (base and invested), both HTML stats/display and combat_stats_v1/v2. Actual shared forest damage consumes calculated physicalDamage. No other class stat coefficient modified.
- Both trial APIs use v2 fallback with attack/magic speeds and regen. Matching mirrors remain preferred.
- Fixed a reproducible pursuit deadlock in server world trial: distance 65.0000000000006 vs 65, causing a zero-length movement loop, no attacks. Tolerance 0.000001 applied consistently to movement and approach flag. No change to nominal range.
- All 39 index.html script tags parsed with JS Function before write. No browser runtime verification. Existing progression/wallet and permissions were not redesigned.

## Continuous combat
|class|before dps|before kills|before potions|before health|before mana|before materials|before deaths|after dps|after kills|after potions|after health|after mana|after materials|after deaths|
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
|archer|15.20|137|69|80.8|85.3|100.6|0|17.15|155|69|82.1|86.2|113.9|0|
|mage|17.15|155|126|80.2|99.1|114.3|0|17.10|155|126|81.2|99.3|113.7|0|
|warrior|16.63|149|27|86.3|80.6|109.7|0|16.60|150|26|85.5|80.8|110.5|0|
|necromancer|18.94|178|0|100.0|99.4|131.1|0|19.00|176|0|100.0|99.2|129.1|0|

## Real spot movement — warrior regression
|lvl|kind|before|after|kills|hp|mp|potions|
|---|---|---|---|---|---|---|---|
|3|wolf|5.00|8.50|5|98.8|100.0|0|
|10|bandit|3.67|18.33|5|98.2|79.4|0|
|13|spirit|19.17|18.55|3|75.6|80.4|0|
|15|golem|11.67|18.00|3|68.9|81.0|0|
|16|spider|18.55|19.73|2|84.8|96.6|1|
|18|bear|16.67|18.43|2|72.0|94.9|1|
|19|leprechaun|19.33|19.50|2|90.4|100.0|2|

## Story progression and economy
XP computed from actual 32 quest rewards (server and client match) and required kills in order, using deployed XP/level curve and level-difference penalties. No bonus kills, no death XP penalties, no travel, no real playthrough. Level 10 after quest 9; level 20 after quest 21 (12 leprechauns); 5,670 gross quest gold by quest 21; 6,095 by quest 22. Starter quest gives 50 recovery potions, 5 return scrolls. Shop recovery = 20 gold, charge = 5 gold, return = 50 gold. All gold is gross before skill purchases, travel and crafting. Early additional skill pair costs 700, starter free. The fixed build doesn't represent every possible skill purchase, and is deliberately conservative. The prior desired target of around quest 30 is not met; do not silently rebalance XP because it affects existing characters. Wallet and inventory remain partly client-owned; no new gold source or price changes were made until authoritative economic controls are implemented.

|quest|start|end|xp|gold|kind|count|
|---|---|---|---|---|---|---|
|1|1|1|40|40|||
|2|1|2|11|100|||
|3|2|2|91|400|||
|4|2|3|78|460|||
|5|3|5|117|610|wolf|10|
|6|5|6|92|710|||
|7|6|7|63|810|||
|8|7|8|30|910|||
|9|8|10|2|1060|||
|10|10|10|202|1335|||
|11|10|12|515|1700|bandit|12|
|12|12|13|217|1965|||
|13|13|15|69|2370|spirit|12|
|14|15|15|349|2655|||
|15|15|16|799|3100|golem|10|
|16|16|16|1119|3405|||
|17|16|18|122|3890|spider|12|
|18|18|18|482|4215|||
|19|18|19|424|4740|bear|10|
|20|19|19|824|5085|||
|21|19|20|839|5670|leprechaun|12|
|22|20|20|1479|6095|||
|23|20|20|2159|6415|||
|24|20|21|11|6895|spirit|14|
|25|21|21|711|7245|||
|26|21|21|1431|7605|||
|27|21|21|2481|8165|golem|10|
|28|21|21|3261|8565|||
|29|21|22|1244|9215|bear|12|
|30|22|22|2084|9665|||
|31|22|22|3939|10385|leprechaun|15|
|32|22|23|771|10935|||

## Level 20 charges and oath I
|k|lvl|dps|kills|hp|mp|potions|charges_used|procs|proc_hits|consumable_gold|
|---|---|---|---|---|---|---|---|---|---|---|
|archer|20|24.27|1|69.1|94.9|4|88|3|15|520|
|mage|20|25.03|1|82.7|100.0|6|70|3|4|470|
|necromancer|20|25.30|1|100.0|100.0|0|100|5|5|500|
|warrior|20|23.55|1|63.7|95.5|2|70|4|12|390|

## Remaining
Necromancer takes most incoming damage through pets with no potions in these single-target runs; mage needs more potions despite good DPS. Do not nerf or normalize from short single-target observations alone; compare longer sessions with multiple mobs, real player gear/pet movement and skill purchases. Actual playthrough, phone UI, gold sustainability, anti-cheat checks, live AFK payouts and PvP require separate tests. Shared forest damage still accepts some client-supplied hit fields; this pass did not make combat or economy fully authoritative.

## Full measured rows
Baseline before any changes:
|k|lvl|kind|dps|kills|hp|mp|potions|received|elapsed|expected_materials|
|---|---|---|---|---|---|---|---|---|---|---|
|archer|1|wolf|7.72|9|66.2|100.0|1|340|120000|5.40|
|archer|2|wolf|7.67|9|73.5|100.0|1|335|120000|5.40|
|archer|3|wolf|7.73|9|80.4|100.0|1|330|120000|5.40|
|archer|4|boar|7.68|5|77.9|96.1|1|340|120000|4.00|
|archer|5|boar|16.50|12|96.3|48.9|1|272|120000|9.60|
|archer|6|boar|16.17|12|97.8|47.0|1|276|120000|9.60|
|archer|7|boar|16.17|12|97.8|49.7|1|272|120000|9.60|
|archer|8|bandit|16.50|9|61.9|60.3|1|390|120000|5.40|
|archer|9|bandit|16.96|9|65.8|62.6|1|384|120000|5.40|
|archer|10|bandit|16.93|9|95.5|96.1|2|408|120000|5.40|
|archer|11|spirit|17.48|7|78.9|89.2|3|536|120000|4.20|
|archer|12|spirit|17.59|7|81.4|89.4|3|536|120000|4.20|
|archer|13|golem|17.33|5|73.9|92.8|4|650|120000|3.00|
|archer|14|golem|17.38|5|71.2|89.3|4|660|120000|3.00|
|archer|15|spider|17.27|4|95.4|100.0|6|804|120000|4.00|
|archer|16|bear|17.72|4|66.5|95.0|6|884|120000|4.80|
|archer|17|leprechaun|17.05|3|81.1|97.3|7|1005|120000|3.60|
|archer|18|thorn|17.23|3|89.3|100.0|8|1056|120000|3.60|
|archer|19|bog|17.17|2|83.4|97.5|8|1139|120000|2.60|
|archer|20|crypt|17.73|2|81.2|94.7|9|1254|120000|2.40|
|mage|1|wolf|8.83|10|93.3|97.0|5|335|120000|6.00|
|mage|2|wolf|8.58|10|64.2|100.0|4|335|120000|6.00|
|mage|3|wolf|8.58|10|68.2|100.0|4|335|120000|6.00|
|mage|4|boar|8.80|6|77.5|100.0|4|340|120000|4.80|
|mage|5|boar|19.16|14|66.1|100.0|3|325|120000|11.20|
|mage|6|boar|18.34|13|69.3|97.8|3|325|120000|10.40|
|mage|7|boar|19.77|14|72.8|100.0|3|330|120000|11.20|
|mage|8|bandit|19.22|10|71.2|97.8|4|396|120000|6.00|
|mage|9|bandit|18.03|9|77.5|99.1|4|402|120000|5.40|
|mage|10|bandit|18.33|10|83.9|96.4|4|396|120000|6.00|
|mage|11|spirit|19.17|8|95.4|98.1|6|536|120000|4.80|
|mage|12|spirit|19.00|8|62.7|100.0|5|520|120000|4.80|
|mage|13|golem|19.49|6|85.1|99.1|7|660|120000|3.60|
|mage|14|golem|19.28|6|81.0|99.1|7|670|120000|3.60|
|mage|15|spider|19.20|5|65.8|100.0|8|804|120000|5.00|
|mage|16|bear|19.76|4|86.9|98.2|9|910|120000|4.80|
|mage|17|leprechaun|19.98|4|100.0|100.0|11|1056|120000|4.80|
|mage|18|thorn|19.64|3|100.0|100.0|11|1056|120000|3.60|
|mage|19|bog|19.52|3|92.1|99.2|11|1139|120000|3.90|
|mage|20|crypt|20.32|2|91.7|100.0|13|1254|120000|2.40|
|necromancer|1|wolf|10.67|12|100.0|100.0|0|330|120000|7.20|
|necromancer|2|wolf|10.89|13|100.0|100.0|0|330|120000|7.80|
|necromancer|3|wolf|10.52|12|100.0|100.0|0|325|120000|7.20|
|necromancer|4|boar|10.90|8|100.0|100.0|0|335|120000|6.40|
|necromancer|5|boar|21.05|15|100.0|98.7|0|325|120000|12.00|
|necromancer|6|boar|20.85|15|100.0|100.0|0|320|120000|12.00|
|necromancer|7|boar|21.44|16|100.0|97.0|0|330|120000|12.80|
|necromancer|8|bandit|20.93|11|100.0|100.0|0|469|120000|6.60|
|necromancer|9|bandit|20.63|11|100.0|98.9|0|483|120000|6.60|
|necromancer|10|bandit|20.38|11|100.0|100.0|0|455|120000|6.60|
|necromancer|11|spirit|20.85|8|100.0|99.2|0|603|120000|4.80|
|necromancer|12|spirit|20.95|8|100.0|97.8|0|594|120000|4.80|
|necromancer|13|golem|21.38|7|100.0|100.0|0|670|120000|4.20|
|necromancer|14|golem|20.74|7|100.0|100.0|0|670|120000|4.20|
|necromancer|15|spider|21.41|6|100.0|99.1|0|804|120000|6.00|
|necromancer|16|bear|20.94|5|100.0|99.1|0|910|120000|6.00|
|necromancer|17|leprechaun|21.20|4|100.0|97.4|0|1072|120000|4.80|
|necromancer|18|thorn|20.96|3|100.0|100.0|0|1156|120000|3.60|
|necromancer|19|bog|20.77|3|100.0|100.0|0|1188|120000|3.90|
|necromancer|20|crypt|21.27|3|100.0|100.0|0|1300|120000|3.60|
|warrior|1|wolf|8.55|10|98.2|100.0|0|345|120000|6.00|
|warrior|2|wolf|8.50|10|98.2|100.0|0|340|120000|6.00|
|warrior|3|wolf|8.38|10|100.0|96.0|0|340|120000|6.00|
|warrior|4|boar|8.62|6|99.9|98.6|0|335|120000|4.80|
|warrior|5|boar|17.94|13|100.0|51.2|0|272|120000|10.40|
|warrior|6|boar|18.44|13|100.0|52.1|0|268|120000|10.40|
|warrior|7|boar|18.56|13|99.9|49.3|0|264|120000|10.40|
|warrior|8|bandit|17.93|9|94.4|50.2|0|396|120000|5.40|
|warrior|9|bandit|17.90|9|94.5|51.1|0|396|120000|5.40|
|warrior|10|bandit|17.98|9|92.5|51.9|0|402|120000|5.40|
|warrior|11|spirit|18.51|7|84.0|88.8|1|528|120000|4.20|
|warrior|12|spirit|19.00|8|85.9|91.4|1|528|120000|4.80|
|warrior|13|golem|19.07|6|66.6|82.7|1|594|120000|3.60|
|warrior|14|golem|18.73|6|71.6|87.0|1|585|120000|3.60|
|warrior|15|spider|18.58|5|60.2|87.9|2|748|120000|5.00|
|warrior|16|bear|18.86|4|72.6|93.3|3|845|120000|4.80|
|warrior|17|leprechaun|18.95|3|67.7|92.7|4|1005|120000|3.60|
|warrior|18|thorn|19.31|3|73.5|94.8|4|1005|120000|3.60|
|warrior|19|bog|19.38|3|99.6|98.5|5|1056|120000|3.90|
|warrior|20|crypt|19.38|2|67.2|95.3|5|1188|120000|2.40|

Post migration:
|k|lvl|kind|dps|kills|hp|mp|potions|received|elapsed|expected_materials|
|---|---|---|---|---|---|---|---|---|---|---|
|archer|1|wolf|8.90|10|79.1|99.0|1|320|120000|6.00|
|archer|2|wolf|9.21|11|76.6|99.0|1|330|120000|6.60|
|archer|3|wolf|9.17|11|83.5|100.0|1|325|120000|6.60|
|archer|4|boar|9.08|6|80.8|96.2|1|335|120000|4.80|
|archer|5|boar|18.63|13|97.8|53.2|1|268|120000|10.40|
|archer|6|boar|18.63|13|98.5|55.6|1|260|120000|10.40|
|archer|7|boar|18.61|13|97.8|58.1|1|264|120000|10.40|
|archer|8|bandit|18.73|10|91.6|86.5|2|408|120000|6.00|
|archer|9|bandit|18.28|9|63.8|62.6|1|390|120000|5.40|
|archer|10|bandit|19.41|10|68.2|72.6|1|384|120000|6.00|
|archer|11|spirit|19.12|8|83.9|91.6|3|520|120000|4.80|
|archer|12|spirit|18.97|8|83.3|91.6|3|528|120000|4.80|
|archer|13|golem|19.00|6|66.7|89.2|4|670|120000|3.60|
|archer|14|golem|19.39|6|73.5|89.2|4|650|120000|3.60|
|archer|15|spider|19.36|5|95.1|96.5|6|804|120000|5.00|
|archer|16|bear|19.63|4|71.0|95.4|6|871|120000|4.80|
|archer|17|leprechaun|19.56|4|79.8|97.3|7|1005|120000|4.80|
|archer|18|thorn|19.20|3|84.8|97.4|8|1072|120000|3.60|
|archer|19|bog|19.82|3|84.0|97.6|8|1139|120000|3.90|
|archer|20|crypt|20.33|2|82.0|94.7|9|1254|120000|2.40|
|mage|1|wolf|9.29|11|100.0|100.0|5|325|120000|6.60|
|mage|2|wolf|8.58|10|67.8|97.0|4|330|120000|6.00|
|mage|3|wolf|8.46|10|69.1|97.0|4|335|120000|6.00|
|mage|4|boar|8.82|6|84.0|100.0|4|330|120000|4.80|
|mage|5|boar|18.54|13|100.0|100.0|4|330|120000|10.40|
|mage|6|boar|18.67|14|70.5|100.0|3|325|120000|11.20|
|mage|7|boar|18.67|14|73.2|100.0|3|330|120000|11.20|
|mage|8|bandit|18.17|9|68.3|99.1|4|402|120000|5.40|
|mage|9|bandit|19.31|10|83.2|100.0|4|396|120000|6.00|
|mage|10|bandit|19.04|10|81.1|97.3|4|402|120000|6.00|
|mage|11|spirit|18.75|8|65.8|100.0|5|512|120000|4.80|
|mage|12|spirit|18.75|8|63.1|100.0|5|520|120000|4.80|
|mage|13|golem|19.76|6|80.7|100.0|7|670|120000|3.60|
|mage|14|golem|19.16|6|80.9|100.0|7|670|120000|3.60|
|mage|15|spider|19.76|5|66.2|100.0|8|804|120000|5.00|
|mage|16|bear|19.05|4|86.3|96.9|9|910|120000|4.80|
|mage|17|leprechaun|19.21|3|100.0|99.2|11|1056|120000|3.60|
|mage|18|thorn|20.04|3|92.0|100.0|11|1072|120000|3.60|
|mage|19|bog|19.95|3|100.0|100.0|11|1122|120000|3.90|
|mage|20|crypt|19.97|2|91.0|100.0|13|1254|120000|2.40|
|necromancer|1|wolf|10.65|12|100.0|100.0|0|330|120000|7.20|
|necromancer|2|wolf|10.73|12|100.0|100.0|0|335|120000|7.20|
|necromancer|3|wolf|10.67|12|100.0|100.0|0|330|120000|7.20|
|necromancer|4|boar|10.73|8|100.0|100.0|0|335|120000|6.40|
|necromancer|5|boar|20.94|15|100.0|100.0|0|320|120000|12.00|
|necromancer|6|boar|21.15|15|100.0|99.6|0|325|120000|12.00|
|necromancer|7|boar|21.16|15|100.0|100.0|0|325|120000|12.00|
|necromancer|8|bandit|20.78|11|100.0|100.0|0|469|120000|6.60|
|necromancer|9|bandit|21.19|11|100.0|100.0|0|469|120000|6.60|
|necromancer|10|bandit|21.42|11|100.0|100.0|0|455|120000|6.60|
|necromancer|11|spirit|21.20|9|100.0|97.4|0|594|120000|5.40|
|necromancer|12|spirit|20.81|8|100.0|97.7|0|594|120000|4.80|
|necromancer|13|golem|21.36|7|100.0|97.6|0|670|120000|4.20|
|necromancer|14|golem|20.94|7|100.0|97.6|0|660|120000|4.20|
|necromancer|15|spider|21.11|6|100.0|100.0|0|804|120000|6.00|
|necromancer|16|bear|20.94|5|100.0|97.3|0|924|120000|6.00|
|necromancer|17|leprechaun|21.08|4|100.0|98.8|0|1056|120000|4.80|
|necromancer|18|thorn|21.12|3|100.0|100.0|0|1122|120000|3.60|
|necromancer|19|bog|20.90|3|100.0|98.2|0|1206|120000|3.90|
|necromancer|20|crypt|21.12|2|100.0|100.0|0|1320|120000|2.40|
|warrior|1|wolf|8.33|9|98.3|96.4|0|345|120000|5.40|
|warrior|2|wolf|8.53|10|98.0|100.0|0|345|120000|6.00|
|warrior|3|wolf|8.50|10|98.5|96.0|0|340|120000|6.00|
|warrior|4|boar|8.68|6|99.4|98.4|0|330|120000|4.80|
|warrior|5|boar|17.90|13|100.0|51.2|0|268|120000|10.40|
|warrior|6|boar|18.19|13|99.1|52.1|0|264|120000|10.40|
|warrior|7|boar|18.67|14|100.0|49.3|0|260|120000|11.20|
|warrior|8|bandit|18.05|9|94.4|50.2|0|396|120000|5.40|
|warrior|9|bandit|18.77|10|95.6|54.6|0|390|120000|6.00|
|warrior|10|bandit|17.90|9|94.6|51.9|0|396|120000|5.40|
|warrior|11|spirit|18.54|7|86.7|91.9|1|520|120000|4.20|
|warrior|12|spirit|18.83|8|88.6|95.0|1|520|120000|4.80|
|warrior|13|golem|18.38|6|69.5|83.4|1|585|120000|3.60|
|warrior|14|golem|18.81|6|68.8|84.5|1|594|120000|3.60|
|warrior|15|spider|19.32|5|70.5|92.4|2|715|120000|5.00|
|warrior|16|bear|18.73|4|72.6|93.3|3|845|120000|4.80|
|warrior|17|leprechaun|19.19|3|71.9|91.9|4|990|120000|3.60|
|warrior|18|thorn|18.82|3|73.5|95.5|4|1005|120000|3.60|
|warrior|19|bog|18.79|3|62.8|92.6|4|1056|120000|3.90|
|warrior|20|crypt|19.15|2|67.2|95.3|5|1188|120000|2.40|

Story spot tests after tolerance:
|k|lvl|kind|dps|kills|hp|mp|potions|received|elapsed|expected_materials|
|---|---|---|---|---|---|---|---|---|---|---|
|archer|3|wolf|9.20|5|77.4|100.0|0|155|60000|3.00|
|archer|10|bandit|18.78|5|67.2|72.1|0|186|60000|3.00|
|archer|13|spirit|19.33|4|70.6|90.0|1|272|60000|2.40|
|archer|15|golem|19.85|3|90.3|97.2|2|330|60000|1.80|
|archer|16|spider|19.28|2|63.9|92.7|2|396|60000|2.00|
|archer|18|bear|19.17|2|100.0|100.0|3|429|60000|2.40|
|archer|19|leprechaun|19.33|2|72.6|95.2|3|495|60000|2.40|
|mage|3|wolf|8.50|5|87.7|100.0|2|165|60000|3.00|
|mage|10|bandit|18.33|5|94.2|100.0|2|192|60000|3.00|
|mage|13|spirit|19.17|4|75.3|100.0|2|248|60000|2.40|
|mage|15|golem|19.37|3|77.2|100.0|3|320|60000|1.80|
|mage|16|spider|19.52|2|94.1|100.0|4|396|60000|2.00|
|mage|18|bear|19.68|2|68.5|100.0|4|462|60000|2.40|
|mage|19|leprechaun|19.83|2|86.5|100.0|5|512|60000|2.40|
|necromancer|3|wolf|10.50|6|100.0|100.0|0|160|60000|3.60|
|necromancer|10|bandit|20.78|5|100.0|100.0|0|231|60000|3.00|
|necromancer|13|spirit|21.13|4|100.0|100.0|0|297|60000|2.40|
|necromancer|15|golem|21.08|3|100.0|100.0|0|330|60000|1.80|
|necromancer|16|spider|20.88|2|100.0|100.0|0|396|60000|2.00|
|necromancer|18|bear|22.75|2|100.0|96.8|0|448|60000|2.40|
|necromancer|19|leprechaun|22.27|2|100.0|100.0|0|528|60000|2.40|
|warrior|3|wolf|8.50|5|98.8|100.0|0|165|60000|3.00|
|warrior|10|bandit|18.33|5|98.2|79.4|0|192|60000|3.00|
|warrior|13|spirit|18.55|3|75.6|80.4|0|264|60000|1.80|
|warrior|15|golem|18.00|3|68.9|81.0|0|288|60000|1.80|
|warrior|16|spider|19.73|2|84.8|96.6|1|363|60000|2.00|
|warrior|18|bear|18.43|2|72.0|94.9|1|416|60000|2.40|
|warrior|19|leprechaun|19.50|2|90.4|100.0|2|495|60000|2.40|
