# Isolated server farm world

Opt-in: `?server-farm-test=1`. Select catalog spot and farm radius (20/30/40m or unlimited inside selected spot). The server uses an isolated copy of active spawn positions and catalog stats, selects nearest live targets, moves and checks the 484 deterministic forest collision circles, and runs copied combat skills, regeneration, potions, cooldowns and summons. One-second cron, internal 50ms simulation steps; client displays snapshots every second. Legacy stationary trials remain supported. Trial duration five minutes. No actual player position, rewards, inventory, or shared monster HP is modified. Target chasing is local steering, not a complete navigation mesh; multi-aggro, monster-specific mechanics, and production authoritative combat are not yet implemented.

Migration order: geometry, world movement, world API. Run tests/server-farm-world.sql after migration; fixtures roll back. Run node tests/server-farm-trial.test.js from root.
