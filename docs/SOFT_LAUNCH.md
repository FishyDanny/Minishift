# Soft launch — the LinkedIn post, the outreach, and what to do with a reply

> Companion to [`LINKEDIN_POST.md`](./LINKEDIN_POST.md), which holds the post
> copy and the reasoning behind its shape. This file is the operational half:
> the video, the ask that is actually deliverable today, the DM sequence, and
> what happens when someone says yes.
>
> Audience: Danny, running this part-time. Everything here is sized for one
> person.

---

## The constraint that shapes the ask

**The backend has no production host.** `vercel.json` still rewrites `/api/*`
to `backend.invalid`, so the site at `minishift-zeta.vercel.app` loads, routes
correctly, and 502s on every API call. The product runs — the demo video was
recorded against a working stack — but it runs on a laptop.

That does not block posting. It blocks exactly one thing: **you cannot say
"I'll get you set up" and mean a login they use on their own.** Until a
backend is reachable, a venue that says yes gets a **screen-share walkthrough
of their real roster**, not an account.

So the ask in the post is a **conversation**, not a signup. That is the right
ask at this stage anyway — five operators telling you what is wrong is worth
more than fifty signups you cannot service — but it should be a decision, not
an accident. Post B in `LINKEDIN_POST.md` stays on hold until the backend is
up, a domain exists, and Stripe can take a payment.

**Order of operations if you want the stronger ask:** pick a host → replace
`backend.invalid` → buy the domain → then the post can offer real accounts.
That is roughly a day of work and it changes "come and look at this" into
"come and use this."

---

## 1. The post

Use **Post A** from [`LINKEDIN_POST.md`](./LINKEDIN_POST.md) — it is already
written and already correct. Two changes for the video:

**Attach the video natively.** Upload the MP4 to LinkedIn directly; never
link to a video host. LinkedIn suppresses reach on posts that send people off
platform, and native video autoplays silently in the feed, which is exactly
what a captioned screen recording is built for.

**Change the last line of Post A** from `Comment "roster" or DM me and I'll
get you set up` to:

> Comment "roster" or DM me and I'll walk you through it on your own roster.

That is deliverable today. The original is not.

**Everything else in Post A stands** — the Sunday-night cafe opening, the
specific 12h/10h/152h numbers, the "it's built, it's not polished" line, and
no link in the body.

### The files

All of these were recorded against the real local stack — a real login, the
real OR-Tools solve, the real publish check. Nothing is mocked up, and every
number on screen came out of the database. They live in `media/`, which is
gitignored; re-record rather than committing them.

| File                                        | Length | What it shows                                                                         |
| ------------------------------------------- | ------ | ------------------------------------------------------------------------------------- |
| `media/minishift-demo-social.mp4`           | 0:48   | **Post this one.** 4:5, cold open on the empty week → limits → solve → publish        |
| `media/minishift-demo-social-thumbnail.jpg` | —      | The filled week, framed 4:5 to match. Use as the post thumbnail                       |
| `media/minishift-teaser-silent.mp4`         | 0:37   | **The teaser.** Empty week → constraints → solve → publish → end card. Needs music    |
| `media/minishift-demo.mp4`                  | 1:38   | The 16:9 master. Signup → venue limits → sample week → empty roster → solve → publish |
| `media/minishift-demo-short.mp4`            | 0:53   | Opens on the unassigned week, then solve → publish                                    |
| `media/minishift-demo-thumbnail.jpg`        | —      | The filled week, 16:9, no caption bar                                                 |

The teaser is a separate recording, not a cut of the long one — the long
version's captions are timed to a 98-second read, so any trim lands
mid-sentence. Its venue sits on the statutory defaults, so the constraint panel
reads 12h/152h/10h: the same three numbers as the post copy.

**Post the social cut.** `scripts/recut-demo.sh` builds it from the 16:9
master: it cold-opens on the empty week, drops the login screen and the 40
seconds of onboarding checklist and sample-week admin that followed it, reframes
to 4:5 for the phone feed, and re-renders the captions — the source ones are
burned into the bottom of the 1600×900 frame and do not survive the crop.

The empty week stays because it is the setup that makes the solve mean
anything; an operator who has not seen it does not feel the payoff. It is the
admin around it that goes. Fall back to the 1:38 master only if you want the
onboarding flow on screen for a specific conversation.

Re-run the script after any re-record — everything in it is derived, so nothing
is lost by regenerating, and `media/` is gitignored.

### Video-specific notes

| Thing      | Do                                                                                                                                                                                                                     |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sound      | There is none, and that is fine — most feed video is watched muted. The captions carry it.                                                                                                                             |
| Captions   | Burned in, so they survive LinkedIn's player. Do not rely on auto-captions — there is no audio to caption.                                                                                                             |
| Resolution | Social cut 1080×1350 (4:5), H.264, ~2.6MB. The master is 1600×900. Both well inside LinkedIn's limits.                                                                                                                 |
| Opening    | The social cut opens on the empty week. Never post a cut that opens on the login screen.                                                                                                                               |
| Thumbnail  | Set it manually to the supplied still — LinkedIn otherwise picks frame one.                                                                                                                                            |
| Legibility | The week grid is still small on a phone. Only a re-record with the browser zoomed in at capture time fixes that; the cut zooms the constraints card and the publish dialog instead, where a narrower crop is possible. |

### Music

The teaser ships **silent** because I cannot supply a licensed track. Get one
cleared for commercial use — LinkedIn is a business post, and "free to
download" is not "free to use commercially". Keep the licence receipt.

Sources that are genuinely usable commercially: **Uppbeat** (free tier, needs
credit), **Pixabay Music** (CC0-style, no credit needed), the **YouTube Audio
Library** (usable off-platform), or **Epidemic Sound** / **Artlist** if you
want it to sound bought.

What to look for: instrumental, 90–110 BPM, builds but does not drop, no vocal.
The video is 37 seconds — take a track over a minute and let the script trim it.

Then one command:

```bash
scripts/add-teaser-music.sh ~/Downloads/track.mp3
# -> media/minishift-teaser.mp4
```

It trims the track to length, fades in over 1s and out over the last 2s, and
normalises to −16 LUFS, the loudness target for speech-free social video. An
unnormalised track is either inaudible or the reason someone mutes the tab.

### The one number that needs watching

Midway through, the video shows the venue tightening its daily maximum from the
12-hour default to **10 hours**, and the solver then enforcing 10 for the rest
of the run. That is a real feature and worth showing — but it means the screen
reads "10h daily maximum" while the post copy says 12.

The captions handle it ("It starts on the Australian defaults… a venue can go
tighter… whichever number you set, the solver treats it as hard"), so it should
not confuse anyone. If a commenter does ask: **12h/152h/10h are the defaults;
10 is what that venue chose; the solver enforces whichever you set.** Do not
let this land as "the numbers are soft" — the whole wedge is that they are not.

---

## 1b. Teaser captions

Three versions. **A** is the compliance-cost hook; **B** drops the dollar
figure; **C** is short enough to sit under a 37-second video without a "see
more" fold. All three end on the same ask, which is the only part that must not
change.

### Before you post any of them — two constraints

**1. Verify the dollar figure on the day.** The Commonwealth penalty unit rose
to **$364 on 1 July 2026** (Crimes (Amount of a Penalty Unit) Instrument 2026),
and most figures still circulating online are calculated on the old $313 or
$330 unit — I found stale numbers on several law-firm pages while checking
this. At $364, standard Fair Work civil penalties work out to roughly **$21,840
per contravention for an individual and $109,200 for a company**, with a higher
tier again for bodies corporate that are not small business employers (fewer
than 15 employees), and 10× for serious contraventions. Copy A says "six
figures", which holds at $364 — but check
[fairwork.gov.au](https://www.fairwork.gov.au/about-us/compliance-and-enforcement/litigation)
before posting a number about penalties to an audience that might act on it.

**2. Do not claim Minishift prevents a fine.** It enforces the hour and rest
limits _you configure_. It does not interpret modern awards and it does not
calculate pay — which is where underpayment penalties actually come from. The
honest claim is the one the copy makes: the roster is where the breach starts,
and this refuses to publish a roster that breaks your limits. Anything stronger
is the "we parse your award" fight that GTM §3 says to stay out of.

### A — the compliance-cost hook (what you asked for)

> Rostering isn't admin. It's a compliance decision you make twenty times a
> week.
>
> Put someone on a close then an open and you've breached the 10-hour rest
> rule. Roll a casual past 12 hours and you've breached the daily cap. Nobody
> notices on the night — it surfaces months later, in a back-pay claim or a
> Fair Work inspection, where contraventions are penalised **per breach** and
> for a company that runs into six figures each.
>
> Most venues manage this in a spreadsheet, on a Sunday night, from memory.
>
> I've built the thing that won't let you.
>
> You set your limits — 12-hour days, 10-hour rest, 152-hour months, or tighter
> if you want. It builds a compliant week in seconds and refuses to publish one
> that breaks them. Staff swap and pick up open shifts themselves.
>
> It's built. It's not polished, and I'd rather hear that from real venues than
> guess.
>
> **I'm looking for 5 Australian businesses with shift staff — hospo, retail,
> gyms, clinics — to try it with me.** Free, and I'll walk you through it on
> your own roster.
>
> Comment "roster" or DM me.

### B — same shape, no dollar figure

Use this if you would rather not put a penalty number in writing. It trades the
number for a sharper picture of the failure, which for an owner-operator is
arguably the stronger fear anyway.

> Every roster is a compliance decision, and most of them get made at 9pm on a
> Sunday in a spreadsheet.
>
> Close then open. Someone's fourth twelve-hour day. The casual who's quietly
> past their monthly hours. None of it announces itself — you find out when
> someone works it out backwards, months later, and asks for the difference.
>
> I've built a roster tool that won't let it happen in the first place.
>
> You set your limits — 12-hour days, 10-hour rest, 152-hour months. It builds
> a compliant week in seconds and refuses to publish one that breaks them.
> Staff swap and pick up open shifts themselves.
>
> It's built. It's not polished, and I'd rather hear that from real venues than
> guess.
>
> **Looking for 5 Australian businesses with shift staff to try it with me.**
> Free, and I'll walk you through it on your own roster.
>
> Comment "roster" or DM me.

### C — short, for the teaser

Roughly 60 words. The whole thing sits above the "see more" fold on mobile,
which matters more with a video than with text.

> Two hours every Sunday building the roster. One close-then-open away from a
> 10-hour rest breach you won't hear about for months.
>
> This does it in one click — and refuses to publish a week that breaks your
> limits. 12-hour days. 10-hour rest. 152-hour months.
>
> Looking for 5 Australian venues with shift staff to try it with me. Free.
>
> Comment "roster" 👇

### Notes on all three

- **No link in the body.** Same reason as Post A: LinkedIn suppresses reach on
  outbound links, and there is nowhere working to send anyone yet.
- **Hashtags, three at most, at the end:** `#hospitality` `#smallbusiness`
  `#rostering`.
- **The first two lines are the whole hook.** Everything from "Nobody notices"
  onward sits behind "see more" — that opening has to earn the click on its
  own.
- **Reply to every comment inside the first hour.** The "comment roster" device
  exists to manufacture exactly that early engagement.

---

## 2. Reply templates

The first hour decides distribution, so reply to everything fast. Keep replies
short — a wall of text in a comment reads as a pitch.

**"roster" / "interested" / any one-word comment**

> Thanks {name} — sending you a DM now.

Then actually DM them the same day. The comment is interest; the DM is the
conversation.

**"How is this different from Deputy?"**

> Two things. Deputy charges per seat, so 25 staff is $100+/mo — this is flat
> per venue. And Deputy warns you about a rest breach; this one won't build the
> roster in the first place. The limits are constraints in the solver, not a
> report you read afterwards.

**"What does it cost?"**

> $29/mo for a single venue up to 25 staff, $69 if you want the HR side too.
> Nothing during this — I'm after feedback, not revenue, until it's had real
> use.

**"Is it live? Can I sign up?"**
Be straight about this one. It is the question the current state makes
awkward, and dodging it is worse than answering it.

> Not yet — I'm running it myself while the first venues use it, so setup is
> me walking you through it rather than a signup link. That's deliberate for
> now; I'd rather fix what's broken with five people than a hundred.

**"Does it do payroll / awards / time clocks?"**

> No, and I'm not going to pretend otherwise — award interpretation is Tanda's
> whole business and I'm not competing there. This is rostering: build the
> week, don't breach the limits, let staff swap and pick up shifts.

**Anything hostile or "another AI startup"**

> Fair. It's a constraint solver, not a language model — same maths as
> timetabling software, it just refuses infeasible rosters. Happy to show you
> if you're curious.

---

## 3. The DM sequence

GTM §4.1 sizes this at 20–30 targeted touches a week. Three messages, then
stop. No automation — these are read by people who can tell.

**Message 1 — intro (same day as the comment, or cold)**

> Hi {name} — saw you're running {venue}. I've built a rostering tool for AU
> venues with shift staff, and I'm looking for five of them to use it with me
> for a month and tell me where it annoys them.
>
> The short version: you set who's available and what needs covering, it
> builds a compliant week in seconds, and it won't publish one that breaches a
> 12-hour day or a 10-hour rest gap.
>
> Free, no catch — I want the feedback more than the $29. Worth 20 minutes?

**Message 2 — value-add (4–5 days later, only if no reply)**

Send something useful whether or not they ever reply. Attach the roster
template or the labour-limits one-pager (GTM §4.2 — these still need writing).

> No worries if the timing's off. Either way, here's the thing I made while
> building this — a one-pager on the AU hour limits that catch venues out
> (12h day, 10h rest, 152h month) and where they usually get breached.
>
> Yours to keep, no strings.

**Message 3 — break-up (a week after that)**

> I'll leave you be — if rostering ever becomes the thing eating your Sundays,
> I'm here. Good luck with {venue}.

Then stop. Log it and move on.

---

## 4. Who to send it to

From GTM §1, the tightest first fit. Filter hard — 20 well-chosen touches beat
100 sprayed ones.

- Sydney/NSW, **5–25 casual staff**, hospitality or retail
- Owner-operator who builds the roster personally
- Buying signals: hiring ads for a duty/roster manager, a seasonal spike, a
  venue that just crossed ~10 staff, or an owner asking "how do you all do
  rosters?" in a hospo group

**Do not approach:** under 5 staff (no pain), over 100 (wrong sales motion),
office-only teams (no shifts, no wedge), non-AU (the compliance rules are the
product).

---

## 5. When someone says yes

Until the backend is hosted, the flow is:

1. **20-minute call, screen-shared.** You drive; they watch their own venue's
   shape go in.
2. **Set their limits live** — timezone, daily max, rest period. It makes the
   point that the numbers are theirs.
3. **Enter their real staff and availability** (or load the sample week if
   they would rather see it first).
4. **Run the solve on their actual week.** This is the moment that sells it.
   Do not talk over it.
5. **Ask one question and shut up:** _"Where does this fall over for you?"_
   Write down the answer verbatim.
6. **Log it as a GitHub issue** the same day, tagged by severity.

Their answer to step 5 is the entire point of the soft launch. Five of those
tells you whether the wedge is real, and it is worth more than the video.

---

## 6. What to watch

No analytics are instrumented, so this is a spreadsheet, updated weekly.

| Metric                      | Where it comes from     | Target   |
| --------------------------- | ----------------------- | -------- |
| Post impressions / comments | LinkedIn post analytics | —        |
| Comments → DM sent          | Manual                  | 100%     |
| DMs → calls booked          | Manual                  | ≥ 20%    |
| Calls → "I'd use this"      | Manual, your judgement  | ≥ 3 of 5 |
| Blockers found per call     | GitHub issues raised    | ≥ 1      |

If five calls produce no "I'd use this", the problem is the wedge or the ICP,
not the distribution — go back to GTM §1 and §2 rather than sending more DMs.

---

## 7. Related

- [`LINKEDIN_POST.md`](./LINKEDIN_POST.md) — the post copy and why it is shaped that way
- [`GTM.md`](./GTM.md) — ICP, channels, funnel targets, objection handling
- [`ABN_APPLICATION.md`](./ABN_APPLICATION.md) §5 — why not to post the Vercel URL
- [`DEPLOY.md`](./DEPLOY.md) §2 — what has to happen before Post B
