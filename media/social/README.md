# Minishift social kit: LinkedIn, Instagram, Facebook

Two weeks of posts, the graphics they use, reply templates, and the rules
that keep every post true to what is live at
**minishift.campsitestudios.net** (checked 1 Oct 2026).

This overrides the older drafts wherever they disagree. `docs/LINKEDIN_POST.md`
and `docs/SOFT_LAUNCH.md` still quote $29/mo, a 14-day trial, a
walkthrough-only call to action, and "refuses to publish". All four are now
wrong. They also lean on **"comment roster"**, which this kit drops on
purpose. Facebook, Instagram and LinkedIn all down-rank posts that ask
people to comment a set word or letter, because they count it as engagement
bait. Here every post ends on an open question, or asks people to send a DM.

Assumed accounts: **LinkedIn** posts go out from Danny's personal profile,
where founder posts reach further than a company page. **Instagram** and
**Facebook** posts go out from a Minishift brand account, written in Danny's
first-person voice and signed off as him.

---

## Before anything goes out

- [ ] **Read and approve every post yourself.** They're written in your
      voice and signed by you. The launch release gate also requires you to
      review every legal and award-related statement before it goes out.
- [ ] **Signup works for a stranger.** On a phone, on mobile data: create a
      fresh account, load the sample week, run the auto-scheduler, publish.
      This is the release gate in `minishift-site/launch/README.md`. If any
      step fails, post only the LinkedIn poll (L2) and the Facebook group
      question, and offer a walkthrough instead of an account.
- [ ] **Say where the data lives.** The site needs to state where customer
      data is stored before you send strangers to it (same release gate).
- [ ] **Inbox ready.** `hello.campsitestudio@gmail.com` is the contact on the
      site, and you can reply within a day.
- [ ] **Bio links.** Set the Instagram bio link and the Facebook page website
      to `https://minishift.campsitestudios.net`.
- [ ] **LinkedIn card.** Paste the URL into LinkedIn Post Inspector once, so
      the link preview in the first comment is fresh.
- [ ] **Don't post the existing videos in `media/` yet.** They were recorded
      in August and show a yellow "TRIAL · 14 days left, upgrade to Pro"
      banner, which contradicts "free, no card". They also show the older
      "returns no roster" behaviour. Re-record first (see
      [Video](#video-after-a-re-record)).

---

## What to say, and what not to

| Say                                                                       | Never say                                                          |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| "your hour and rest limits (12h a day, 152h a month, 10h rest by default)" | "award compliant", "Fair Work compliant", "avoid fines"            |
| "won't assign a shift that breaks a limit"                                 | "refuses to publish" (publish _flags_ breaches; the owner decides) |
| "tells you why a shift is still open"                                      | fill rates ("21/21", "100% coverage")                              |
| "free early access, no card, every feature included"                       | any price, plan name or trial, or a promise about future pricing   |
| "a constraint solver"                                                      | "AI-powered"                                                       |
| "staff see their shifts when they sign in"                                 | "staff get notified" (not built yet)                               |
| "the sample week; staff are fictional"                                     | customer quotes, logos or user counts you can't back up            |
| an open question; "send me a DM"                                          | "comment ROSTER", "drop a letter", "save this", "tag a friend"     |

Never mention Monitor anywhere.

---

## The files

All images are in this folder. Each one is exact size; upload it as is.

| File                            | Size      | Use                                                           |
| ------------------------------- | --------- | ------------------------------------------------------------- |
| `carousel-01.png` … `-07.png`   | 1080×1350 | Instagram carousel, Facebook multi-photo post                 |
| `minishift-carousel.pdf`        | 7 pages   | LinkedIn document post (the same seven slides)                |
| `post-headline.png`             | 1080×1350 | Single image: the site headline over the filled sample week   |
| `post-question.png`             | 1080×1350 | Question post: "What eats the most time when you do the roster?" |
| `story-01.png`                  | 1080×1920 | Story with room for a poll sticker                            |
| `story-02.png`                  | 1080×1920 | Story: why a shift is still open                              |
| `story-03.png`                  | 1080×1920 | Story with room for a link sticker                            |

The carousel slides, in order: (1) Sunday 9pm, the week is empty; (2) the
spreadsheet adds up hours but doesn't stop you; (3) the three numbers; (4)
hard rules, not warnings; (5) it tells you why; (6) swaps without the group
chat; (7) free early access.

**To change any wording,** edit `src/kit.html` and run
`bash media/social/src/render.sh` from the repo root. Every PNG and the PDF
regenerate in about a minute. It needs Edge or Chrome, plus internet access
for the fonts.

---

## Two-week schedule

Start Tuesday 6 October. Monday is Labour Day in NSW, the ACT and SA.
Daylight saving started on 4 October, so all times below are Sydney time
(AEDT).

| Day         | LinkedIn (Danny)            | Instagram (Minishift)                           | Facebook (Minishift)                  |
| ----------- | --------------------------- | ----------------------------------------------- | ------------------------------------- |
| Tue 6 Oct   | **L1** carousel PDF, 8–9am  |                                                 |                                       |
| Wed 7 Oct   |                             |                                                 | **FB1** multi-photo, 2–3pm            |
| Thu 8 Oct   | **L2** question, 8–9am      |                                                 | Group question (any day, rules first) |
| Sun 11 Oct  |                             | **IG1** carousel, 6–7pm + Stories 1–3           |                                       |
| Mon 12 Oct  |                             | Story: poll results                             |                                       |
| Tue 13 Oct  | **L3** "why it's open", 8–9am |                                               |                                       |
| Wed 14 Oct  |                             | **IG2** question, 2–3pm                         | **FB2** question, 2–3pm               |
| Thu 15 Oct  | **L4** three numbers, 8–9am |                                                 |                                       |
| Sun 18 Oct  |                             | **IG3** headline (or the Reel, if re-recorded)  | **FB3** headline                      |

Mid-afternoon (2–4pm) is the quiet stretch between lunch and dinner service.
Sunday evening is when owners are actually doing the roster, which is the
whole premise of the carousel.

---

## LinkedIn (Danny's profile)

Rules from `docs/LINKEDIN_POST.md` still hold. Never put the link in the
post body; it goes in the first comment. Use three hashtags at most, at the
end. Reply to every comment within the first hour.

### L1: carousel document (Tue 6 Oct)

Attach `minishift-carousel.pdf` as a document. Title: **Sunday night's
roster, sorted**.

> Every Sunday night, somewhere in Australia, a café owner is rebuilding next
> week's roster in a spreadsheet.
>
> Who's available. Who's already on 38 hours. Whether putting Sam on a close
> and then an open leaves nine hours' rest. Two hours later it's done, and
> then someone texts "can't make Thursday".
>
> I've built the thing that does this for you, and it's now open for free
> early access.
>
> Minishift fills next week's open shifts from your staff's availability. Your
> hour and rest limits (12 hours a day, 152 a month and 10 hours between shifts
> by default) are hard rules for the scheduler, not warnings. If a shift can't
> be filled without breaking one, it stays open and Minishift tells you
> exactly why.
>
> Staff trade shifts and bid on open ones in the app. You approve, and every
> swap is checked against your limits first.
>
> No card, nothing to pay, every feature included while it's in early access.
> It's built for Australian cafés, gyms and clinics with 5 to 100 shift staff.
>
> All I'd ask in return: tell me where it annoys you.
>
> The link's in the first comment. If you'd rather I walk you through it on
> your own roster, send me a message.
>
> #hospitality #smallbusiness #rostering

**First comment (post it yourself, straight away):**

> Free early access, no card: https://minishift.campsitestudios.net
>
> One thing to be upfront about: it doesn't interpret awards or work out pay.
> It enforces the hour and rest limits you set.

### L2: question (Thu 8 Oct)

Text only, no image.

> Question for anyone running a venue with shift staff: cafés, gyms, clinics,
> retail.
>
> How does next week's roster actually get built at your place? Spreadsheet,
> whiteboard, an app, or something held together with texts? And which part
> of it do you dread?
>
> I'm building a rostering tool, and I'd rather know how it's really done than
> guess. I read every reply.
>
> #hospitality #smallbusiness #rostering

Every reply is a real operator telling you how they work. DM anyone who
answers with detail. A native LinkedIn poll is an alternative here, but some
2026 reports say LinkedIn now shows polls less widely, and a vote tells you
less than a sentence does.

### L3: "it tells you why" (Tue 13 Oct)

Attach `carousel-05.png` as a single image.

> Most rostering mistakes aren't carelessness. They're a rule nobody could see
> from the spreadsheet.
>
> When I built Minishift's scheduler I made one decision early: it never
> breaks a limit to fill a shift. If it can't fill one, it leaves it open and
> tells you exactly why.
>
> Here's an example from the sample week every new account can load.
>
> Saturday close, 4pm to 9pm. Five people aren't available. The sixth, Jordan,
> opens at 6am on Sunday. Put Jordan on the close and that's nine hours' rest.
> The venue's minimum is ten.
>
> A spreadsheet would let you do it. You'd find out when Jordan is dragging
> through Sunday's open, or months later when someone does the maths.
>
> Minishift leaves the shift open, shows you the reason, and lets you open it
> for bidding or change someone's availability and run it again.
>
> When a shift can't be covered at your place, what's your usual move? Call
> around, cover it yourself, or bring someone in early?
>
> #hospitality #smallbusiness #rostering

### L4: the three numbers (Thu 15 Oct)

Attach `carousel-03.png`.

> Three numbers worth checking before you publish next week's roster:
>
> 12 hours: the most one person works in a day.
> 152 hours: the most one person works in a month.
> 10 hours: the least rest between one shift and the next.
>
> They're Minishift's defaults, not a legal ruling. Your award may set
> something different, so check it on the Fair Work Ombudsman's site, and you
> can set your own numbers in Settings.
>
> The point isn't the exact numbers. It's that they get checked every time:
> while the roster is being built, when staff swap or bid on a shift, and
> again when you publish.
>
> Where does your roster usually go wrong: the hours, the rest gaps, or
> something none of these catch?
>
> #hospitality #smallbusiness #rostering

---

## Instagram (Minishift account)

Captions can't hold clickable links, so every post says "link in bio".
Use five hashtags per post, mixed up between posts.

### IG1: carousel (Sun 11 Oct, 6–7pm)

Upload `carousel-01.png` to `carousel-07.png` in order.

> Sunday, 9pm. Next week's roster is empty. Sound familiar?
>
> Minishift fills next week's shifts from your staff's availability, keeps to
> your hour and rest limits, and tells you why any shift is still open. Staff
> swap and bid on open shifts in the app, not the group chat.
>
> Free early access for Aussie cafés, gyms and clinics. No card. Link in bio.
>
> Who does the roster at your place, and when? Curious whether Sunday night
> is as universal as it feels.
>
> — Danny, founder
>
> #cafeowner #hospitalityaustralia #smallbusinessaustralia #rostering #gymowner

Afterwards, share the post to your story with a "new post" sticker.

### Stories (Sun 11 Oct, same evening)

1. `story-01.png` with a **poll sticker** in the empty middle. Options:
   **Spreadsheet** · **Paper** · **An app** · **In my head**.
2. `story-02.png`, no sticker needed.
3. `story-03.png` with a **link sticker** in the empty middle, pointing to
   `https://minishift.campsitestudios.net`. Sticker text: **Get early
   access**.
4. **Monday:** screenshot the poll results and post them as a story with one
   line of reaction. Story 1 promises this, so don't skip it.

Save all four to a Highlight called **Rostering**.

### IG2: question (Wed 14 Oct, 2–3pm)

Upload `post-question.png`.

> Be honest: what eats the most time when you do the roster?
>
> For some it's chasing availability. For others it's the sick call at 6am,
> or checking nobody's been put on a close then an open. What is it for you?
>
> In Minishift, staff enter their own availability, and the scheduler won't
> put anyone on a close then an open inside your rest limit. Free early
> access, link in bio.
>
> #cafeowner #hospitalityaustralia #smallbusinessaustralia #shiftwork #rostering

Reply to every answer with a follow-up question. Anyone who describes real
pain gets a DM (template below).

### IG3: headline (Sun 18 Oct)

Upload `post-headline.png`, or the Reel if you've re-recorded by then.

> Roster your crew in minutes, not your whole weekend.
>
> What it does:
> → fills next week's open shifts from staff availability
> → won't assign anyone past your hour and rest limits (12h day, 152h month,
> 10h rest by default, or set your own)
> → tells you why any shift is still open
> → staff swap and bid on shifts; you approve
> → keeps a receipt every time you publish
>
> What it doesn't do: interpret your award or work out pay. It enforces the
> limits you set.
>
> Free early access, no card. Link in bio, or send me a DM and I'll walk you
> through it on your own roster.
>
> — Danny
>
> #smallbusinessaustralia #cafeowner #clinicowner #gymowner #rostering

---

## Facebook (Minishift page)

Facebook shows posts with links to fewer people, so the link goes in the
first comment here too. Hashtags do little on Facebook; skip them.

### FB1: multi-photo (Wed 7 Oct, 2–3pm)

Upload all seven carousel images in one post. Facebook shows the first four
as a grid, and slide 1 leads.

> Sunday, 9pm, and next week's roster is empty. If that's you, this is for
> you.
>
> I'm Danny, and I've built Minishift for Australian cafés, gyms and clinics
> with shift staff. It fills next week's open shifts from your staff's
> availability without breaking your hour and rest limits: 12 hours a day,
> 152 a month and 10 hours between shifts by default. If it can't fill a
> shift, it leaves it open and tells you why.
>
> Staff swap shifts and bid on open ones in the app, so the group chat can go
> back to being a group chat.
>
> It's free while it's in early access. No card, every feature included. Link
> in the comments.
>
> What's the one thing that always goes wrong with your roster? Tell me below.
> I read every comment.

**First comment:** `Free early access, no card: https://minishift.campsitestudios.net`

### FB2: question (Wed 14 Oct, 2–3pm)

Upload `post-question.png`.

> Quick one for venue owners: what eats the most time when you do the roster?
> Availability, sick calls, checking hours, keeping it fair, or something else?
> Genuinely curious, as I'm building something to fix the worst of it.

### FB3: headline (Sun 18 Oct)

Upload `post-headline.png` with the IG3 caption, minus the hashtags and with
"link in the comments" in place of "link in bio".

### Facebook groups

Group posts are where hospitality owners actually ask each other about
rosters, and also where self-promotion gets you removed. Read each group's
rules first, and get moderator approval where the rules require it. The
longer draft is in `minishift-site/launch/community.md` on `main`. Use this
shorter one for groups that allow no product mentions:

> For those of you who do your own rosters: how do you catch rest gaps
> between shifts, like a close followed by an open? Spreadsheets add up the
> hours fine, but I haven't seen one that flags that.
>
> Full disclosure, I'm building a rostering tool, so I'm asking to learn what
> actually works rather than to sell anything here.

Only mention Minishift if someone asks. Then reply with the link, if the
rules allow it.

---

## Video (after a re-record)

The demo scripts on `main` (`scripts/demo/record-demo.mjs`, updated 1 Oct)
already narrate the early access wording. Re-record, rebuild the 4:5 cut
with `scripts/recut-demo.sh` (on `site-merge`), then check that the banner
and the "returns no roster" caption are gone.

**Where to post it:** natively everywhere. Use the 4:5 cut as-is on
LinkedIn, the Instagram feed and Facebook. For Reels and Stories, make a
9:16 version with a blurred fill behind it:

```bash
ffmpeg -i media/minishift-demo-social.mp4 -filter_complex "[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=40:5[bg];[0:v]scale=1080:-2[fg];[bg][fg]overlay=0:160" -c:a copy media/social/minishift-demo-9x16.mp4
```

`overlay=0:160` sits the frame high on purpose. The burned-in captions then
land well above the Reels caption and username area at the bottom of the
screen. Pull one frame and check this before posting.

**Caption (any platform):**

> Two hours every Sunday building the roster, and one close-then-open away
> from a rest breach you won't hear about for months.
>
> Minishift fills the week in seconds and won't assign anyone past your hour
> and rest limits: 12-hour days, 152-hour months and 10 hours' rest by
> default.
>
> Free early access for Australian venues with shift staff. No card. Link in
> bio / first comment.

---

## Replies and DMs

Speed matters more than polish in the first hour. Keep replies short; a wall
of text in a comment reads as a pitch.

**Any comment that shows interest or describes real roster pain**

> Thanks {name}, sending you a DM now.

**The DM (same day):**

> Hi {name}, thanks for commenting. Two ways to try it, whichever suits:
>
> 1. Sign up yourself at minishift.campsitestudios.net. It's free, no card,
>    and you can load a sample week to see it working before you add your own
>    team.
> 2. A 20-minute screen share where I set it up with your actual staff and
>    shifts.
>
> Either way, I'd love to hear where it falls over for you.

**"What does it cost?"**

> Nothing right now. It's a free early access build: there's no billing set
> up, no card to enter, and every feature is included. I'm after feedback,
> not revenue.

**"Does it know my award? Does it do pay?"**

> No. It enforces the hour and rest limits you set (12h a day, 152h a month,
> 10h rest by default). It doesn't interpret awards or work out pay, and it
> isn't legal advice. Your award is the place to check what applies.

**"Do staff get notified?"**

> Not yet. Staff see their shifts when they sign in. Email notifications are
> planned.

**"How's it different from {other tool}?"**

> I'll leave the comparison to you, but the main idea is that your limits are
> rules inside the scheduler. It never proposes a shift that breaks one, and
> when it can't fill a shift it tells you exactly why.

**"Another AI startup"**

> Fair, but it's a constraint solver, not a chatbot: the same maths as
> timetabling software. Happy to show you.

---

## What to track

Keep a spreadsheet, updated weekly. There's no analytics on the site, so
ask each new signup how they heard about Minishift.

| Per post                      | Where                   |
| ----------------------------- | ----------------------- |
| Impressions / reach           | Each platform's insights |
| Comments, saves (Instagram), shares | Each platform's insights |
| DMs sent → replies            | Manual                  |
| Walkthroughs booked           | Manual                  |
| Signups that mention the post | Ask them                |

After two weeks, check which platform produced conversations, not just
likes. Double down on that one; GTM §5 says the same about channels.
