# Sentinel Vision

Share your resume as a link, and see when it is opened, roughly where, on what device and for how long.

**Live site:** https://sentinel-vision-five.vercel.app

Built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Supabase (Postgres, Auth, Storage) and Resend. Hosted on Vercel.

## What it does

- Upload a PDF and get a link such as `/view/jane-doe-cv`. You can change the address.
- Set the link to expire after 1 to 7 months, turn it off at any time, or leave it on.
- See each time it was opened: time, approximate location, device, browser and time on screen. Export it as CSV.
- Optionally get an email when a resume is opened.

## How it works

```
                        Browser                                   Server                          Supabase
Owner   ── dashboard ──────────────────────────────────────────────────────────────▶  Postgres + Storage
           (user's own session; row-level security decides what it may touch)

Viewer  ── GET /view/<slug> ──────▶  page checks expiry and ownership,  ───────────▶  signed file URL
                                     using the service-role key                       (valid 10 minutes)
        ── POST /api/track ───────▶  validates, rate-limits, inserts    ───────────▶  analytics_events
                                     then emails the owner (Resend)
```

There are two ways in to the data, with different rules:

1. **Signed-in owners** talk to Supabase straight from the browser with the public key. Row-level security in Postgres limits them to their own rows and files.
2. **Anonymous viewers** never talk to the database. They reach the server, which uses the service-role key. That key bypasses row-level security, so the server code does its own checks.

### Where things are

| Path (in `sentinel/`) | Purpose |
| --- | --- |
| `src/proxy.ts` | Runs before each page: Content-Security-Policy, and redirects for `/dashboard` and `/login` |
| `src/app/view/[id]/page.tsx` | Public resume page. Checks the link, then creates a temporary file URL |
| `src/app/api/track/route.ts` | Records views and time on screen |
| `src/app/auth/callback/route.ts` | Where the link in a confirmation email lands |
| `src/app/dashboard/` | The owner's list, the record for each resume, and the delete action |
| `src/hooks/use-tracking.ts` | Browser side of tracking: one view, then its visible time |
| `src/lib/` | Shared logic, the email sender and the three Supabase clients |
| `supabase/schema.sql` | Tables, constraints, row-level security and storage rules |
| `tests/` | Unit tests for `src/lib` |

## Security

- **Private files.** The storage bucket is private. Files are only reachable through a signed URL made after the link has been checked, so turning a link off also cuts off the file. A URL that was already handed out works for up to 10 minutes more.
- **Row-level security** on both tables and on storage. Views can't be written with the public key, and owners can't change which file a resume points to.
- **Tracking API.** Device and location come from request headers, never from the request body. Reading time can only grow, and never past the time that has really elapsed. Limits apply per address and per resume.
- **Content-Security-Policy** with a new nonce per request, so injected scripts don't run. Also `X-Frame-Options`, `nosniff`, a referrer policy and HSTS.
- **Redirects** after sign-in only go to paths on this site.
- **Session cookies** are readable by JavaScript, because the browser client needs them. This is how Supabase's SSR library works, and it is why the Content-Security-Policy matters.

## Privacy

Viewers see a notice on every resume page. Their IP address is not stored, no cookies are set, and nothing is recorded if the browser sends Do Not Track or Global Privacy Control. No third party is contacted from the resume page apart from the file storage. See `/privacy`.

## Running it

You need Node.js 22.18 or later and a Supabase project.

```bash
git clone https://github.com/Dhruv-Mann/Sentinel-Vision.git
cd Sentinel-Vision/sentinel
npm install
cp .env.example .env.local   # then fill in the values
npm run dev
```

In Supabase:

1. Run all of `supabase/schema.sql` in the SQL Editor. It is safe to run again, and it upgrades older databases.
2. Under **Authentication > URL Configuration**, set the site URL and add `<your site>/auth/callback` to the redirect URLs.
3. Under **Authentication > Email Templates**, include `{{ .Token }}` in the "Confirm signup" and "Reset password" emails. The sign-in page asks for that code.
4. Under the password settings, require at least 8 characters with mixed case, a digit and a symbol. The rule in the form is only a hint.

| Command | |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm test` | Unit tests |
| `npm run typecheck` / `npm run lint` | Static checks |

### Deploying

Import the repository in Vercel, set the root directory to `sentinel`, and add the variables from `.env.example`. When upgrading an existing site, **deploy first and run `schema.sql` afterwards**.

Email only reaches other users once you verify a domain in Resend and set `RESEND_FROM_EMAIL`.

## Known limits

- Location comes from headers that Vercel adds, so it shows as "Unknown" in development or on other hosts.
- The per-address rate limit is kept in memory by each server instance. The per-resume limit is enforced through the database.
- The dashboard adds up views in the browser. With very many views, that belongs in a database function.

## License

MIT, see [LICENSE](LICENSE). Questions: dhruvmann139@gmail.com
