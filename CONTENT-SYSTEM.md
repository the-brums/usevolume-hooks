# Rapid Content System: From Hook Catalog to Posted Clips

The [@usevolume hooks catalog](https://the-brums.github.io/usevolume-hooks/) already shows us which hook formats beat an account's usual views, and by how much. This plan turns that library into a weekly habit: pick a few formats, get them in front of the team in a form they can shoot the same day, score what goes live against our own baseline, and keep the winners where everyone can find them.

The whole thing runs on a weekly cycle and two small JSON files in this repo. No new tools required.

---

## 1. The growth loop

Each week moves through five steps: Draft, Deploy, Measure, Modify, Update.

### Draft (Monday, about 45 minutes)

1. Open the catalog and filter by the on-screen format the team can actually shoot this week (talking head, voiceover, slideshow, green screen, screen recording, skit).
2. Pick 3 to 5 formats with a strong **median vs. usual** number and at least a handful of accounts behind it. A format that worked for ten accounts tells us more than one breakout post.
3. Fill in the `[brackets]` for our brand and topic. Write the opening line in full, the way it will be said or shown on screen.
4. Give each concept a Hook ID (`H-001`, `H-002`, and so on, counting up and never reusing one). Note the catalog ID it came from (for example `H0441`) so the source card and its proof stay one click away.
5. Add a one-sentence visual direction for the first frame.

### Deploy

- Add the week's concepts to `data/concepts.json`. That file feeds a **Weekly Concept Drops** view on the site, so the team has one link to open instead of a thread to scroll.
- Post the clips on TikTok, Instagram, and X. Put the Hook ID in the caption notes, the file name, or the tracking sheet (whatever each platform allows) so every post can be matched back to its concept.
- Log the post URL, platform, and post time when it goes live.

### Measure (48 hours and 7 days after posting)

Score every post twice: once at 48 hours for an early read, and again at 7 days for the decision.

| Metric | How to calculate it | Why it's there |
|---|---|---|
| Lift vs. account median | Post views ÷ the account's median views over the last 30 days | Same benchmark the Volume cards use, so our results compare directly to the catalog |
| 3-second hold rate | Viewers still watching at 3 seconds ÷ viewers who started | Tells us whether the hook itself held attention |
| Saves + shares per 1K views | (Saves + shares) ÷ views × 1,000 | Shows whether people found it worth keeping or sending on |
| Click-through or conversion | Link clicks or signups ÷ views | Shows whether reach turned into action |

Log results in a shared sheet or in `data/results.json`, one row per post per checkpoint.

### Modify (at the 7-day score)

| Bucket | Rule | What we do |
|---|---|---|
| **Scale** | 2x median or better | Write 3 new variations right away: same format, new angle, new opening frame |
| **Tweak** | 1x to 2x | Keep the hook, change the opening frame, pacing, or delivery, and post again |
| **Kill** | Below 1x | Archive it with one line on why it missed (weak first frame, wrong format for the topic, off-brand tone) |

Sort by the 7-day lift. Use 3-second hold to explain a miss: a hook with strong hold but weak lift points to a problem after the opening, while weak hold points to the hook itself.

### Update

When a concept lands in Scale and at least one remix of it also beats the median, promote it to a **House Winners** tier inside the site catalog, next to the Volume cards. Each House Winner keeps its Hook ID, our own lift numbers, and links to our posts. Over time the team starts from what has worked for our audience, with the Volume library as the source of new ideas to test.

---

## 2. Grab-and-Shoot Concept Drops

Long briefs and Slack walls of text slow people down. Instead, the team gets a weekly **Concept Drop**: a visual board of 5 to 7 cards styled like the Volume poster cards, shared as one link from the site (and pasted into Slack once).

### What goes on each card

| Part of the card | Example |
|---|---|
| Hook ID and format | `H-014 · Tell Me [Type] Without Telling Me` |
| Exact opening line | The words for the first 3 seconds, ready to say or put on screen |
| Frame 1 visual direction | What the camera sees in second 1, with a format tag: `talking head`, `b-roll`, `slideshow`, `green screen` |
| Effort badge | `10 min · phone only` or `30 min · screen recording` |
| Why it works, plus 2 proof links | The format's median lift from the Volume catalog, and links to two real reference posts |
| Claim and ship slot | Owner, target post date, and status: `Open → Claimed → Shot → Live → Scored` |

A teammate should be able to open a card, claim it, and shoot within 15 minutes.

### Tone: a 60-second voice riff

Each drop comes with a short voice note or Loom (60 seconds) from whoever drafted it. It covers the energy we want, who the clip is talking to, and what to avoid. Creators hear the tone and then put it in their own words, which keeps delivery natural.

### The 15-minute "Winners & Remix" huddle

Once a week, same time:

1. Look at last week's top 2 posts by lift and say in one sentence each why they worked.
2. Pick 3 remixes of those winners for next week's drop.
3. Pick 2 wildcards from the catalog that we haven't tried yet.

Anything else goes in writing afterward.

---

## 3. 30-day rollout

**Week 1: Set up**
- [ ] Record each account's 30-day median views as the baseline.
- [ ] Create `data/concepts.json` and `data/results.json` (or a Google Sheet with the same columns).
- [ ] Draft the first 5 concepts and assign Hook IDs.
- [ ] Agree on where Hook IDs get recorded for each platform.

**Week 2: First drop**
- [ ] Build the first Concept Drop as poster-style cards. Until the site view exists, a shared slide or image board works.
- [ ] Record the 60-second voice riff.
- [ ] Have the team claim cards and post.
- [ ] Take 48-hour scores on the first posts.

**Week 3: First full loop**
- [ ] Take 7-day scores and sort each post into Scale, Tweak, or Kill.
- [ ] Run the first Winners & Remix huddle.
- [ ] Add the Weekly Concept Drops view to the site if it is still missing.

**Week 4: Start compounding**
- [ ] Promote the first House Winners to the catalog.
- [ ] Review the numbers: posts shipped, share of posts at 2x or better, and time from concept to live.
- [ ] Decide what to keep, cut, or automate for month two.

---

## Suggested file shapes

`data/concepts.json`
```json
{
  "week": "2026-12-21",
  "concepts": [
    {
      "hook_id": "H-001",
      "source_catalog_id": "H0441",
      "format": "Tell Me [Type] Without Telling Me",
      "opening_line": "",
      "frame_1": "",
      "on_screen_format": "skit",
      "effort": "10 min · phone only",
      "proof_links": [],
      "owner": "",
      "target_date": "",
      "status": "Open"
    }
  ]
}
```

`data/results.json`
```json
{
  "results": [
    {
      "hook_id": "H-001",
      "platform": "TikTok",
      "post_url": "",
      "checkpoint": "48h",
      "views": null,
      "account_median_30d": null,
      "lift": null,
      "hold_3s": null,
      "saves_shares_per_1k": null,
      "click_through": null,
      "bucket": ""
    }
  ]
}
```
