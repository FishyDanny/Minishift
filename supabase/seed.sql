-- Minishift local-dev seed.
-- `supabase db reset` (or `supabase start`) applies migrations then this seed.
-- A profile row is created automatically per new auth user by the
-- handle_new_user() trigger defined in 001_initial_schema.sql — so to get a
-- seeded admin, register a user through the app against local Supabase and
-- then update its profile here-style:

INSERT INTO public.companies (name)
VALUES ('Brew & Co Café')
ON CONFLICT DO NOTHING;

-- After registering your first user via the app, promote them to admin + link:
-- UPDATE public.profiles
--   SET role = 'admin', company_id = (SELECT id FROM companies WHERE name = 'Brew & Co Café')
--   WHERE email = 'you@brewco.cafe';