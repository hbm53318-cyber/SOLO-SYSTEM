create index if not exists challenge_steps_challenge_id_idx
  on public.challenge_steps(challenge_id);
create index if not exists quest_completions_quest_id_idx
  on public.quest_completions(quest_id);