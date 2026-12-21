-- Separate 1-second job; no live character or material updates.
select cron.schedule('reborn-server-farm-trial','1 second','select reborn_internal.farm_trial_tick();');