# Pro Pack AI dashboarding offer: vision (draft, 2026-11-30)

> Working name. The final name is not decided yet. PM: Joost Mouw until 31/12/2026; successor not named yet.
> Compiled from the BA Module Roadmap project (`projects/pro-pack/`), the Pro Pack UX spec draft 0.1 and the meeting of Kévin Vitoz, Maxence Bourguignon and Joost Mouw on 30 November 2026. Marked ⚠ = still to confirm by Joost.

## V1. Information

| | |
|---|---|
| Feature | Pro Pack AI dashboarding offer (working name) |
| Module | Business Analytics, data analysis module (place in the AX menu not decided) |
| PM | Joost Mouw until 31/12/2026 |
| Timing | December 2026: vision, lot specs, clickable prototype and build to-dos complete, ready to hand over. Build from Q1 2027 by the team after Joost (inferred; no date committed). **Update 2026-12-03:** plan proposal (not committed): kick-off 9/12, a first test on a Fanalists client on the Arenametrix data structure before the end of December, first test client on dashboards end of January 2027, the first six end of February. Core: an MCP server on a well-working Arenametrix data structure for Fanalists clients, with dashboarding on top. Plan: https://docs.google.com/document/d/1uIYqEmwBo3P1xFFKmIaFsEfmbo1T3ECQeZvcxp1Fi_4/edit |
| Fidelity | Clickable, mock data |

## V2. Context and struggle

The new Pro offer: our own AI data tool in which clients build their own dashboards by asking, replacing the Looker we offer today. It is an extra on top of Insights, not a replacement of it.

Fanalists clients get their dashboards from Looker: a fixed library per client type, built and maintained in LookML by one person, who leaves on 31/12/2026. Clients cannot build a dashboard themselves; anything new goes through a request. Looker reads only the Fanalists warehouse, so it does not fit the move to Arenametrix, and its per-seat licence makes it expensive to roll out to every client. The goal is to stop depending on that licence and still let clients build their own insights at scale. The offer starts with the six first Fanalists clients to migrate and is built on the Arenametrix dataset, so it later runs for AXG clients too.

- **Struggle:** weekly, high. Looker is used as a weekly source of truth: 6,190 scheduled deliveries in 90 days, Monday peak; 91 client accounts on 87 clients.
- **Client pain (inferred from an earlier AI question tool used by Fanalists clients):** clients want to ask their own questions about their own data. 48 free questions in two weeks; 24 of them on "how are sales going against last year, and what should we do".
- **How it gets built (Kévin, 30/11, as read by Claude):** an MCP plus context files, iterated per client, on an AX MCP on the segmentation engine, with the Looker dashboards of the six as the requirements and the yardstick ("same figures as in Looker").

## V3. The bet

- **Value moment:** a client asks its own question and sees the answer with how it is calculated, without a request and without waiting. Example: sales lag the previous edition for one audience; that day it makes a segment of that audience and runs a campaign.
- **Competes with:** Looker (Fanalists), Excel downloads (1,769 in 90 days), fixed AX sales pages and Looker / Power BI as "Advanced pro" (AXG). Switch reason: build it yourself, no per-seat licence, same data as the CRM and campaigns.
- **Action path:** number, segment, campaign, result back on the dashboard (the three-level loop).
- **KPIs (proposal ⚠):**
  1. Parity with Looker per beta client: % of tiles with the same figure within an agreed tolerance. Decides whether a client switches Looker off.
  2. Clients off Looker: count, of 87.
  3. Looker seats cancelled: seats and $ a month (today 130 seats at $18).
  4. Self-built tiles per active client: count a month.
  5. Weekly active accounts: count a week, against the Looker baseline.
- **Kill criteria:** ⚠ not set. To be set by Joost after seeing the prototype.

## V4. Goals, non-goals, guidelines

**Goals**
1. A client user opens a ready-made dashboard that gives the same figures as its Looker dashboard.
2. A client user adds a tile by asking a question in plain words, and sees how the number is calculated.
3. A saved dashboard refreshes daily without the AI, and can be shared within the account.

**Not in scope**
- Replacing or changing Insights (the cards in the standard package).
- A public link outside the client account (data stays in the platform, CoDir 15/10).
- Interpretation and advice on a number (ARENAPulse, level 2).
- The real MCP, AI and data connection: the prototype runs on mock data.

**Guidelines**
- The AI calculates nothing: it picks a tool and fills in its parameters; the number comes from the engine with a fixed definition. (Update 2026-12-03: how the query is formed is the developers' choice; the definitions in the context keep totals equal to today's figures.)
- Every tile shows how it is calculated.
- No data, no answer: a question the data cannot answer is refused, not guessed.
- Ambiguous words are asked back before counting.
- "Data as of [date of last import]" on every dashboard.

## V5. Jobs to be done

| # | Job | Evidence |
|---|---|---|
| 01 | **See my numbers as I did in Looker**: when I start my week, I want my usual dashboards with the same figures, so that I can keep reporting without a gap | observed (Looker usage, Monday peak) |
| 02 | **Ask my own question** (core): when sales or my audience raise a question, I want to ask it in my own words and get a tile, so that I don't wait for a request. Feels: in control of my own data | observed (questions in an earlier AI question tool, Fanalists clients) |
| 03 | **Compare with before**: when an edition or season is on sale, I want to compare it with the previous one, so that I see early whether I lag | observed (Comparative ticketing, 35 clients) |
| 04 | **Share with my team**: when I have a view that works, I want my colleagues to see it too, so that we look at the same numbers | inferred (Kévin 30/11; scheduled deliveries) |
| 05 | **Act on what I see**: when a group lags, I want to turn it into a segment, so that I can run a campaign | inferred (three-level loop) |
| 06 | **Use my own AI tool**: when I work in Claude, I want to reach my Arenametrix data there, so that I don't switch tools | assumed ⚠ (Kévin 30/11; fewer than 10% of clients use Claude, Cédric 26/11) |

## V6. Structure

Current solution: Looker (Fanalists). Keep: the ready-made library per client type, audience as a filter on every dashboard, comparison, scheduled delivery. Fix: clients cannot build or change a dashboard themselves.

```
┌ AX app shell (existing) ─────────────────────────────────┐
│ Sidebar: Dashboards (place in menu not decided)          │
│  ├ Dashboards list                                       │
│  │   ├ Ready-made (library, gated by the client's data)  │
│  │   └ Mine & shared                                     │
│  └ Dashboard                                             │
│      ├ Filters + Compare + "Data as of"                  │
│      ├ Tile grid ── Tile detail (how calculated)         │
│      ├ Ask panel (question → tile → Keep)                │
│      └ Share (within the account)                        │
└──────────────────────────────────────────────────────────┘
```

## V7. Lot roadmap: see ROADMAP.md
