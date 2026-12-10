drop policy if exists "players create own stats" on public.player_stats;
drop policy if exists "players update own stats" on public.player_stats;
revoke insert, update, delete on public.player_stats from authenticated;
grant select on public.player_stats to authenticated;