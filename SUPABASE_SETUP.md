# Supabase + GitHub Pages setup

The application is a static PWA. The browser uses only the project's publishable key; the database is protected by Row Level Security (RLS).

## Supabase Auth URL configuration
After GitHub Pages is enabled, set the Supabase Auth Site URL to:

`https://hbm53318-cyber.github.io/SOLO-SYSTEM/`

Add the same URL to the allowed Redirect URLs. If you later use a custom domain, add that URL too.

## GitHub Pages
1. Open repository Settings → Pages.
2. Under Build and deployment, select GitHub Actions.
3. Pushes to `main` deploy the site automatically. You can also run the workflow manually from Actions.

## Important
- Keep the `sb_publishable_...` key in the frontend only; it is intended for public clients.
- Never put a Supabase secret or service_role key in this repository or browser code.
- RLS is enabled on all player tables. Each signed-in user can access only rows owned by their own user ID.
- Do not collect body photos or use appearance scoring. The player profile stores preferences, goals and activity choices instead.
