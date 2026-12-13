-- Store each player's personal goal profile as a small, validated JSON document.
-- The existing player_profiles RLS policies continue to protect this column.
ALTER TABLE public.player_profiles
  ADD COLUMN IF NOT EXISTS player_goal jsonb
  NOT NULL DEFAULT '{
    "mode": "general",
    "template": "balanced",
    "name": "توازن شامل",
    "attributes": {
      "agility": 3,
      "functional_strength": 3,
      "endurance": 3,
      "mobility": 3,
      "balance": 3,
      "focus": 3,
      "recovery": 2
    },
    "custom_note": ""
  }'::jsonb;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'player_profiles_goal_shape_check'
      AND conrelid = 'public.player_profiles'::regclass
  ) THEN
    ALTER TABLE public.player_profiles
      ADD CONSTRAINT player_profiles_goal_shape_check
      CHECK (
        jsonb_typeof(player_goal) = 'object'
        AND player_goal ? 'attributes'
        AND jsonb_typeof(player_goal->'attributes') = 'object'
        AND COALESCE(player_goal->>'mode', '') IN ('general', 'template', 'custom')
      );
  END IF;
END $$;
