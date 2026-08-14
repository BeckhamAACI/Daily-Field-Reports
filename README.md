# Daily Field Report — Job Log

A shared, multi-user web app for daily field reports: every project manager signs in,
fills out a report, and everyone on the team can search and pull up any job's history.
Works in any phone or tablet browser — no app store install needed.

This doc assumes no prior web-hosting experience. It'll take about 20–30 minutes the
first time. You (or whoever sets this up) will need:

- A free **Supabase** account (this is your database + login system) — supabase.com
- A free **Vercel** account (this hosts the actual website) — vercel.com
- A **GitHub** account, to hold the code so Vercel can deploy it — github.com

---

## Step 1 — Create the database (Supabase)

1. Go to supabase.com, sign up, and click **New Project**.
2. Give it a name (e.g. "daily-field-reports") and a database password — save that
   password somewhere safe, you likely won't need it again but it's your master key.
3. Once the project finishes setting up (~2 minutes), go to the **SQL Editor** in the
   left sidebar.
4. Open the file `supabase/schema.sql` from this project, copy its entire contents,
   paste it into the SQL Editor, and click **Run**. This creates the `reports` table
   and locks it down so only signed-in users can read or write to it.
5. Go to **Project Settings → API** (left sidebar, gear icon). You'll need two values
   from this page in Step 3:
   - **Project URL**
   - **anon public** key (a long string of letters and numbers)

That's your database and login system done — Supabase handles user accounts and
passwords for you, so this app never has to store a password itself.

### Restricting sign-ups to your team only (recommended)

By default, anyone with your app's link can create an account. To lock that down:

- In Supabase, go to **Authentication → Sign In / Providers**, and turn off
  "Allow new users to sign up."
- Then, for each PM you want on the app, go to **Authentication → Users → Add User**
  and create their account yourself (you set a temporary password and tell them to
  change it, or use "Send invite" if you've set up email sending).

You can leave sign-ups open at first while you're testing with your own team, then
lock it down once everyone has an account.

---

## Step 2 — Put the code on GitHub

1. Go to github.com, sign in (or create a free account).
2. Click **New repository**, name it (e.g. `daily-field-reports`), keep it Private,
   and create it.
3. Upload this entire project folder to that repository. The easiest way if you're
   not familiar with git: on the new repo's page, click **uploading an existing file**
   and drag in everything from this folder *except* the `node_modules` folder (there
   isn't one in what we've given you, so you can just drag the whole folder in).

---

## Step 3 — Deploy the website (Vercel)

1. Go to vercel.com and sign up using your GitHub account — this lets Vercel see
   your repositories.
2. Click **Add New → Project**, and pick the `daily-field-reports` repo you just
   created.
3. Before clicking Deploy, open **Environment Variables** and add these two,
   using the values you copied from Supabase in Step 1:

   | Name                            | Value                            |
   |----------------------------------|-----------------------------------|
   | `NEXT_PUBLIC_SUPABASE_URL`       | your Supabase Project URL         |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY`  | your Supabase anon public key     |

4. Click **Deploy**. In about a minute, Vercel gives you a live URL like
   `daily-field-reports.vercel.app`.

That URL is your app. Send it to your team — that's the whole rollout.

### Optional: your own domain (e.g. reports.yourcompany.com)

In your Vercel project, go to **Settings → Domains** and add your subdomain, then
follow Vercel's instructions for the one DNS record your IT person or domain
registrar needs to add. Takes a few minutes to go live.

---

## Step 4 — Using it day to day

- **Anyone with an account** goes to the app URL, signs in, and can submit a new
  report or search all past ones — from a phone, tablet, or computer, in the browser.
  No app to install; on a phone you can add it to the home screen for a shortcut
  (in Chrome/Safari: Share → "Add to Home Screen").
- **All reports are shared.** Every signed-in user sees every project's reports.
  There's no per-project restriction in this version — if you need PMs to only see
  their own jobs, that's a further step (see "What this doesn't do yet" below).
- **PDFs** are generated on the spot from the Download PDF button on any report and
  saved wherever the browser saves downloads — there's no automatic filing into a
  specific job folder (see below).

---

## Adding account approval + admin controls (recommended)

This version adds real security on top of the basics: new sign-ups don't get
access automatically, you (and anyone else you choose) approve them by hand,
and only admins can delete a report — with the delete option tucked out of
sight for everyone else.

### Step A — run the new database migration

1. In Supabase, open the **SQL Editor** again.
2. Open `supabase/migration-002-approval-and-admin.sql` from this project,
   copy all of it, paste it into the SQL Editor, and click **Run**.
3. This adds a `profiles` table (tracking who's approved and who's an admin),
   and tightens the report rules so unapproved users can't read or write
   anything, and only admins can delete.

### Step B — add the service role key

The admin features (approving people, deleting accounts) need one more key
from Supabase — one that's powerful, so it's kept server-side only, never
sent to anyone's browser.

1. In Supabase: **Project Settings → API**.
2. Copy the **service_role** key (below the anon key — Supabase will warn you
   it's secret; that's correct, treat it like a master password).
3. In Vercel: **Settings → Environment Variables**, add:

   | Name | Value |
   |---|---|
   | `SUPABASE_SERVICE_ROLE_KEY` | the service_role key |

4. Redeploy (Vercel → Deployments → the three-dot menu on the latest one → Redeploy).

### Step C — make yourself (and your dad) an admin

Sign up for an account in the app first (through the normal Request Account
screen), then in Supabase's **SQL Editor**, run:

```sql
update public.profiles set approved = true, is_admin = true
where email = 'you@example.com';
```

Run it again with your dad's email once he's signed up too. After this, both
of you will see an **Admin** link in the top navigation bar.

### Step D — how it works day to day

- **New sign-ups** land in a "waiting on approval" screen — they can't see or
  submit any reports until an admin approves them.
- **Admins** go to the **Admin** page (top nav) to see pending requests and
  click **Approve** or **Deny**. Approved members can also be **Revoked**
  (blocks access, keeps the account) or fully **Deleted** (removes the
  account entirely) from the same page.
- **Deleting a report** is now admin-only, and isn't shown as a normal
  button — on a report's detail page, admins will find a small
  **"Admin options"** disclosure at the very bottom with the delete action
  inside it. Non-admins never see it at all, and the database itself blocks
  the action even if someone tried to force it — it's not just hidden, it's
  actually locked down.

### Troubleshooting: "I ran the migration but don't see the Admin link"

This happens if your account was created **before** you ran migration 002 —
the automatic profile-creation trigger only fires for new sign-ups going
forward. Backfill it once with this in the SQL Editor:

```sql
insert into public.profiles (id, email, approved, is_admin)
select id, email, false, false
from auth.users
where id not in (select id from public.profiles);
```

Then run the "make yourself admin" update from Step C again, and fully sign
out and back in (not just a refresh) so the app re-checks your status.

### Editing a report

Any approved team member can click **Edit Report** on a report's detail page
to fix mistakes or add missed details — it reopens the same form, pre-filled,
and saves changes to that same report instead of creating a new one. Only
**deleting** a report is admin-restricted.



Without this, the approval flow still works fully through the Admin page —
you'd just need to check it yourself now and then. To get a nudge by email
instead:

1. Sign up free at **resend.com** and grab an API key from their dashboard.
2. In Vercel, add these environment variables:

   | Name | Value |
   |---|---|
   | `RESEND_API_KEY` | your Resend API key |
   | `ADMIN_EMAILS` | `you@example.com,dad@example.com` (comma-separated) |

3. Redeploy. From then on, every new sign-up request sends both of you a
   short email with a link to the Admin page.

(The default sender address works out of the box for testing. If you want
the email to come from your own domain instead of Resend's shared test
address, verify a domain in Resend and set `ADMIN_NOTIFY_FROM` too.)

---

## What this doesn't do yet

Being upfront about the edges, so nothing surprises you:

- **No automatic filing to a job folder.** Downloading a PDF is one click, but
  moving it into "the folder for that job" (SharePoint, Google Drive, a network
  share) needs a real integration — technically possible as a next step, but not
  built here.
- **No per-project access control.** Any approved user sees every report.
  Restricting visibility by project (e.g. a PM only sees their own jobs) is a
  further database change a developer could add.
- **Email confirmation is no longer an issue** — once you've run migration 002,
  new accounts are created already-confirmed, so nobody hits the earlier
  "auth.supabase.io timed out" problem from clicking a confirmation link.

None of these are hard to add later — they just weren't part of the original ask.
If you want any of them, a developer (or I can, in a future session) can build them
directly on top of this.

---

## Local development (for a developer working on this later)

```
npm install
cp .env.example .env.local   # fill in your Supabase URL + anon key
npm run dev                  # runs at http://localhost:3000
```
trigger deploy
