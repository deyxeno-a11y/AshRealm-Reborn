-- Keep the shared world progressing even without any connected browser.
create extension if not exists pg_cron;
select cron.schedule('reborn-shared-forest-respawn','5 seconds','select reborn_internal.shared_forest_tick();');