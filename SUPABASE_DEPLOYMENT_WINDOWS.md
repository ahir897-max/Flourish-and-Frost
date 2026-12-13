# Flourish & Frost Supabase Deployment on Windows

This guide deploys the existing `make-server-6aa5e583` function and applies the
versioned migrations without resetting the database or deleting existing data.

## Files that must exist

Confirm the downloaded project contains:

```text
supabase/config.toml
supabase/functions/make-server-6aa5e583/index.ts
supabase/functions/server/index.tsx
supabase/functions/server/kv_store.tsx
supabase/migrations/20261001000000_secure_make_kv_store.sql
supabase/migrations/20261001000001_secure_gallery_storage.sql
scripts/deploy-supabase.ps1
```

The tracked function entrypoint imports the existing Figma Make server source.
The source is not duplicated.

## What the migrations are based on

- `kv_store.tsx` explicitly uses `public.kv_store_6aa5e583` with a text primary
  key and a non-null JSONB value.
- `galleryAPI.ts` and the server explicitly use the existing public bucket named
  `gallery-photos`.
- Supabase Auth owns customer credentials, so no replacement user table is
  created.
- Products, roles, orders, payments, and settings remain JSON records in the
  existing key-value model.

No additional business table or Storage bucket is created.

## 1. Confirm a backup

In Supabase Dashboard, open the existing project and go to **Database →
Backups**. Confirm a recent backup before applying any production migration.

## 2. Obtain credentials without sharing them

### Supabase access token

Open the Supabase account menu → **Account Settings / Preferences → Access
Tokens** and create a new deployment token. If scoped tokens are offered, allow
project read, database migration/write, database pooling read, and Edge Function
write access.

### Database password

Open **Project Settings → Database**. Use the existing database password from
your password manager. If it is unavailable, reset it there and update any
external tools that use a direct PostgreSQL connection.

Never paste either value into source code, frontend environment variables,
Git, or chat.

## 3. Open PowerShell in the project root

In File Explorer, open the downloaded project folder. Right-click empty space
and choose **Open in Terminal**, or open the folder in VS Code and select
**Terminal → New Terminal**.

The terminal must be in the folder containing `package.json`, `src`,
`supabase`, and `scripts`.

Verify:

```powershell
Get-Location
Test-Path .\scripts\deploy-supabase.ps1
pnpm --version
```

`Test-Path` must return `True`.

## 4. Allow the local script for this process only

Do not permanently weaken the PowerShell execution policy. Use a process-only
override:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

This setting disappears when the terminal closes.

## 5. Run the guarded script

```powershell
.\scripts\deploy-supabase.ps1
```

PowerShell prompts for the access token and database password using secure,
non-echoing input. The script temporarily exposes them only to its own process
because the Supabase CLI requires environment variables. The values are removed
or restored in `finally`, including when deployment fails.

The script:

1. Verifies all required files.
2. Applies only pending migrations with `db push`.
3. Never runs `db reset`.
4. Deploys only `make-server-6aa5e583`.
5. Does not use `--prune`.
6. Verifies `/health`.
7. Verifies the database-backed `/products` endpoint.

Expected final output:

```text
Deployment and live verification completed successfully.
```

## 6. Verify manually

Run:

```powershell
$url = "https://sttwmfzyycwcjemxpihh.supabase.co/functions/v1/make-server-6aa5e583/health"
$response = Invoke-WebRequest -Uri $url -Method Get
$response.StatusCode
$response.Content
```

Expected:

```text
200
{"status":"ok"}
```

In Supabase Dashboard → **Edge Functions**, confirm
`make-server-6aa5e583` is active.

## 7. Configure Auth URLs

In Supabase Dashboard, open **Authentication → URL Configuration**:

1. Set **Site URL** to the production website origin.
2. Add the production callback
   `https://YOUR-WEBSITE-ORIGIN/customer/login` to **Redirect URLs**.
3. Add the corresponding preview callback only while testing in preview.

The callback is required for the Forgot password email to return users to the
password-update form. Do not use a wildcard redirect for the production domain.

In **Authentication → Users**, confirm the existing Owner user has the exact,
confirmed email `tamannaankona896@gmail.com`. Do not create a second admin
login flow or store an Owner role in browser metadata; the Edge Function's
email allowlist is authoritative.

## 8. Verify RLS in SQL Editor

Run this read-only query:

```sql
select c.relname, c.relrowsecurity
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname = 'kv_store_6aa5e583';
```

`relrowsecurity` must be `true`.

Confirm direct grants:

```sql
select grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name = 'kv_store_6aa5e583'
order by grantee, privilege_type;
```

`anon` and `authenticated` must not have direct table grants.

Confirm gallery policies:

```sql
select policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'storage'
  and tablename = 'objects'
order by policyname;
```

The `gallery-photos` bucket must have public `SELECT` access and no direct
anonymous/customer mutation policy. Owner mutations go through the
Owner-authorized Edge Function using the service role.

## 9. Run the live acceptance checks

Use a private browser window and test with the real Owner plus a separate Gmail
customer account:

1. Sign up the customer with name, email, password, and matching confirmation,
   then complete email confirmation if enabled.
2. Log in as the customer and confirm redirect to `/customer`.
3. Use **Forgot password**, open the email link, set a new password, and log in.
4. Place a cash order and a bKash order; confirm both appear only in that
   customer's dashboard.
5. Log in through the same page as `tamannaankona896@gmail.com`; confirm redirect
   to `/admin` and that the Owner navigation option appears.
6. Add, edit, and delete a product, save, reload the page, and confirm the
   public Pricing and Order pages show the persisted values.
7. Edit an add-on and flavour price, save, reload, and confirm they persist.
8. Upload, edit, and delete a gallery photo and confirm both the image and its
   `.meta.json` sidecar behave together in the `gallery-photos` bucket.
9. Confirm/reject orders, change order status, verify/reject bKash payments,
   reload both dashboards, and confirm the saved statuses remain.
10. Leave both dashboards open for at least 30 seconds after an update and
    confirm the new-order/customer-status notice appears.
11. Attempt `/admin` and an admin API request as the customer; both must be
    denied or redirected.

## If deployment fails

- Do not run `supabase db reset`.
- Do not add `--prune`.
- Do not delete migration history.
- Keep the terminal open long enough to copy only the non-secret error text.
- Credentials are removed from the process automatically when the script exits.
