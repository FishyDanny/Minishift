# Supabase Environment Setup

Create a `.env` file inside the `/server` directory and add the following lines:

```bash
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_KEY=your-service-role-key
```

You can find these values in your Supabase dashboard under **Project Settings → API**.
I also sent to discord chat.

Make sure **not to commit** the `.env` file to version control 
(ensure it is in `.gitignore`)
