--- BEGIN LLM SPEC ---

# SPEC: Pro Pack AI dashboarding offer: Lot 1: dashboards, ask, compare, share

## Vision context (read first)
- Feature: Pro Pack AI dashboarding offer (working name), area: Business Analytics, data analysis module.
- Overall context: the new Pro offer replaces the Looker dashboards Fanalists offers today with our own AI tool in which clients build dashboards by asking. It is an extra on top of Insights, not a replacement. Starts with the six first Fanalists clients to migrate; built on the Arenametrix dataset.
- This lot unlocks: 02 Ask my own question (core), 01 See my numbers as in Looker, 03 Compare with before, 04 Share with my team.
- Fidelity: Clickable, mock data. Example client "Demo Events", shaped on a ticketing client profile (Fanbase, Ticketing, Live ticketing, Comparative ticketing). All numbers are fake.
- Full vision: specs/pro-pack-ai-dashboarding/vision.md

## Already built in prior lots: EXTEND, do not rebuild
> First lot: no prior lot code. Folder: src/features/ProPack/.
> Reuse: BreakdownBars from src/features/InsightCards/InsightCard.jsx; the shared design system components.

## Goals
1. Open a ready-made dashboard with the same tiles as the client's Looker dashboard.
2. Add a tile by asking; every tile shows how it is calculated.
3. Save a dashboard; it refreshes daily without the AI; share it within the account.

## Not in scope
- Insights (cards) and any change to them.
- Drill to rows, create segment, schedule, download, overlap (Lot 2).
- The client's own AI tool (Lot 3).
- Public links outside the account.

## User stories

### Story 1: Open my dashboards
- Reached via: sidebar "Dashboards (Pro)".
- Page header "Dashboards", meta "Demo Events · Pro Pack (working name)".
- Two sections: "Ready-made" (library dashboards switched on for the client's data, with a "Same as Looker" tag for the four rebuilt ones) and "Mine & shared" (saved by users, with owner and shared state).
- Primary action: "New dashboard".
- Click a dashboard to open it.

### Story 2: Read a dashboard
- Filters bar: Event, Period, Audience (Arenametrix segments and Brevo lists), Paid tickets only (toggle).
- "Compare with": None / Previous edition / Same period last year. When set, number tiles show the % change and series tiles show the comparison line.
- Meta line: "Data as of 29 Nov 2026 · refreshes daily, no AI used to show this dashboard".
- Tile grid, 3 columns. Tile forms: number (value + change), line over time (with comparison line), bar breakdown, cumulative curve to event day.
- Each tile: title, ⓘ "How this is calculated" opens the tile detail.
- States via StatePreview: ready, loading, empty (new dashboard), error.

### Story 3: Ask for a tile (core)
- "Ask" button opens a side panel with a question box and example questions.
- On Ask: a scripted stand-in for the AI shows "Picking a tool…" then the result:
  - A tile preview plus "How this is calculated": tool, measure, conditions, period, comparison, definition.
  - Ambiguous word ("returning"): the panel asks one question back with two options before counting.
  - Data not held ("weather"): a refusal saying which data is missing; no number.
- "Keep on dashboard" adds the tile with a short highlight; "Change" lets the user ask again ("as a bar chart", "split by age").

### Story 4: Tile detail
- Panel with the chart, and "How this is calculated": tool, measure, conditions, filters applied from the dashboard, definition with its version, source "Arenametrix segmentation engine".
- Note: "In Lot 2: see the people behind this number, and make a segment".

### Story 5: Save and share
- On a ready-made dashboard with added tiles: "Save as my dashboard" (name). It then appears under "Mine & shared".
- "Share": modal with colleagues of the account, each View or Can edit. Note "Only people in your Arenametrix account. No public links."
- Toast confirmations.

## Data (mock)
- Account: Demo Events. Events: Summer Festival 2026 (on sale), Summer Festival 2025, Winter Nights 2026.
- Audiences: All contacts, Newsletter opt-in, Returning buyers 2025, VIP list (Brevo).
- Numbers are fake and must look plausible; no real client figures.

--- END LLM SPEC ---
