# LinkedIn launch copy

> Two posts. **Post A is the one to use now.** Post B is for when someone can go
> from post to a working account without you in the loop — you only get one
> launch post, so do not spend it while the signup path is broken.
>
> **Update, 4 October 2026:** the backend is now hosted at
> https://minishift.campsitestudios.net and the product is a free early access
> build, so Stripe is no longer a condition for either post. What still stands
> between Post B and a stranger signing up alone: the live marketing site asks
> visitors to register interest instead of linking to signup, and there is no
> email delivery yet (#73).
>
> **The operational half — the demo video, reply templates, the DM sequence and
> what to do when someone says yes — is in [`SOFT_LAUNCH.md`](./SOFT_LAUNCH.md).**
> It also revises Post A's closing line to a walkthrough, written when there was
> no hosted backend.

---

## Why Post A and not a launch post

When this was written, the CTA on the site led to a register form that could
not reach the backend. The backend is hosted now, but the live marketing site
still asks visitors to register interest, and without email (#73) nobody can
reset a password or receive an invite. A launch post at reach would still send
strangers to a half-finished path — the worst possible first impression on the
exact audience you most want.

Post A converts through **conversation**, so the broken signup never gets hit.
It is also just a better ask at this stage: five venues telling you what is
wrong is worth more than fifty signups you cannot service.

**Do not put a link in the post body.** LinkedIn suppresses reach on posts with
outbound links. The domain exists now (https://minishift.campsitestudios.net);
put the link in a comment later, if at all.

---

## Post A — use now

> Every Sunday, somewhere in Sydney, a café owner is rebuilding next week's
> roster in a spreadsheet.
>
> They're cross-referencing who's available, who's already done 38 hours, who
> can't work Tuesday, and whether putting Sam on a close-then-open breaches the
> 10-hour rest rule. It takes two hours. Then someone texts "can't make
> Thursday" and half of it is wrong.
>
> I've been building the thing that does this automatically.
>
> You set your staff, their availability and your limits. It generates a
> compliant week in seconds — 12-hour daily max, 10-hour rest between shifts,
> 152-hour months — and it refuses to publish a roster that breaks them. Staff
> swap and bid on open shifts themselves; you just approve.
>
> It's built. It's not polished, and I'd rather find that out from real venues
> than guess.
>
> **I'm looking for 5 Australian businesses with shift staff — hospo, retail,
> gyms, clinics — to use it with me for a month. Free, and I'll do the setup
> myself.** In exchange I want to hear exactly where it annoys you.
>
> Comment "roster" or DM me and I'll get you set up.

**Length:** ~180 words. The first two lines are the hook — everything after
"spreadsheet." sits behind "see more", so that line has to earn the click.

### Why it is shaped this way

- **Opens on the customer, not the product.** The first line is a scene the ICP
  recognises; the product does not appear until line five.
- **The compliance numbers are the proof.** 12h / 10h / 152h are specific,
  checkable, and the thing no spreadsheet does. Vague "AI-powered scheduling"
  copy reads like every other post in the feed.
- **"It's not polished" is doing work.** It sets expectations honestly, and it
  is disarming — people help builders, they ignore vendors.
- **The ask is specific and small.** "5 businesses, one month, free, I do the
  setup" is easy to say yes to. "Sign up for a trial" is not.
- **No link.** Reach, plus nothing to break.

---

## Post B — hold until live

Use only once **all** of these are true: the backend is reachable and a real
domain is in place (both true since 1 October 2026), and the live marketing
site's main button goes to a working signup rather than "register interest".

> Minishift is live.
>
> It auto-generates rosters for Australian businesses with shift staff, and it
> will not publish one that breaches a limit — 12-hour daily max, 10-hour rest
> between shifts, 152-hour months. Staff trade and bid on open shifts; managers
> approve with a compliance check run before it goes through.
>
> It's a free early access build: there's no billing set up, so there's nothing
> to pay and no card to enter.
>
> Built it because the alternative for most small venues is a spreadsheet and a
> group chat, and that combination is how people end up rostered onto a
> close-then-open.
>
> [link in comments]

---

## Practical notes

| Thing      | Do                                                                                                                               |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Timing     | Tue–Thu morning, AEST. Avoid Friday afternoon and weekends.                                                                      |
| Hashtags   | Three at most, at the end: `#hospitality` `#smallbusiness` `#rostering`. More than three reads as spam.                          |
| Link       | Not in the body. First comment at the earliest. The domain is live: https://minishift.campsitestudios.net                        |
| First hour | Reply to every comment quickly — early engagement drives distribution. "Comment roster" exists to manufacture exactly that.      |
| Image      | The post is fine without one. If you add one, use a real screenshot of the roster screen, not a stock photo and not the OG card. |
| Follow-up  | Anyone who comments, DM them the same day. The comment is interest; the DM is the conversation that gets you the venue.          |

## Before Post B goes out

- Domain purchased and live, and `og:url` / `og:image` in `client/public/index.html`
  point at it: done (`https://minishift.campsitestudios.net/`).
- Re-scrape via [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/).
  LinkedIn caches share cards hard; without a re-scrape the old one persists for
  days, and if you posted while the URL was wrong it will keep showing wrong.
- A signup from the live marketing site completes end to end on
  https://minishift.campsitestudios.net. (Stripe live is not needed while the
  product is free early access.)
