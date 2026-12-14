# SOLO SYSTEM

Arabic-first, RTL personal progression PWA with an original anime/RPG-inspired interface.

## Current implementation
- Email/password sign-up and sign-in through Supabase Auth.
- Player onboarding: display name, training location, experience level, weekly activity target, personal growth goals, and available home equipment.
- Dashboard with XP, levels, ranks (E → SS), quest completion count, active days, daily missions, and recent history.
- Custom missions with capped XP rewards and one completion per mission per day.
- Persistent editable player goals, including character-inspired skill-focus templates and a player-defined balanced attribute allocation.
- Immersive Anime Mode toggle with a cinematic blue-violet interface and system notifications.
- PWA manifest, app icon, and offline app-shell caching.
- Long-term challenge board with editable milestones.
- Skill tree points by focus area, automatically increased by quest completions.
- Automatic title unlocks at milestone counts and cosmetic inventory unlocks at XP milestones.
- Activity log and per-player history tables prepared in the database.

## Backend
- Supabase project: `SOLO-SYSTEM` in EU West.
- Supabase Auth + Postgres.
- Row Level Security is enabled on all player tables.
- XP is awarded by a database trigger; player stats are read-only from the client.
- Only the publishable API key is included in the frontend. Never expose a secret or service-role key.

## Privacy and wellbeing
- No body photos, body-shape analysis, appearance scoring, or weight-loss targets.
- Progress is based on consistency and self-selected goals.
- Training is optional and should be adapted to the player's comfort and circumstances.
- Each account can access only its own player data.

## Deploy
See [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) for GitHub Pages and Supabase Auth URL setup.


## Expanded edition
The legacy release remains available at the repository root. The expanded edition is published separately at:
`/expanded/`

Expanded modules include five-day global and profile-based monthly exams, server-awarded exam XP, exam-only on-device camera counting for a limited wall-movement task, opt-in lifetime/weekly/monthly XP rankings, difficulty-sensitive mission rewards, pantry-based and general meal ideas, nutrition logs, an interactive Three.js movement guide, selectable anime-inspired mentors with separate form/mentor artwork, mentor-led daily skill quests, weekly activity summaries, and milestone tiers in the skill tree. The expanded dashboard also includes a local-only focus timer with break cycles and a private daily reflection codex; these entries stay on the player device and do not award XP. Camera access is requested only when the player reaches the camera task in an active exam; video is not uploaded or stored by the app.
