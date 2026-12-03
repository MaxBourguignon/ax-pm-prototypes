# Pro Pack AI dashboarding offer: lot roadmap

| Lot | JTBD | Impact | Key features | Status |
|-----|------|--------|--------------|--------|
| Lot 1 | 02 Ask my own question (core), 01 See my numbers, 03 Compare, 04 Share | High: the core job, plus what the six beta clients need to compare with Looker | Dashboards list (ready-made + mine) · dashboard with filters incl. audience, Compare, "Data as of" · Ask panel: question → tile with "How this is calculated" → Keep; asks back on ambiguous words; refuses without data · tile detail · save as new dashboard · share within the account | 🏗 prototype (mock data) |
| Lot 2 | 05 Act on what I see, 04 Share (scheduled) | Med: closes the loop to campaigns; replaces Looker's scheduled deliveries | Drill to the rows behind a tile · create a segment from a tile · schedule delivery (PDF / email) · download CSV / PDF · overlap between events | 📋 planned |
| Lot 3 | 06 Use my own AI tool | Low/Med: fewer than 10% of clients use Claude (Cédric, 26/11); Kévin wants both modes | Arenametrix connector in the client's AI tool, login per user, same tools; "keep" puts an answer on the client's dashboard. Needs Kévin's decision against the CoDir line (data stays in the platform) | 📋 planned, decision pending |

Legend: 📋 planned · 🔨 speccing · 🏗 building · ✅ shipped

Underneath every lot (not front-end, not in the prototype): the field mapping Fanalists to Arenametrix, an MCP on the segmentation engine, one set of definitions, status on a past date, a field catalogue and context per client.

Update 2026-12-03: core is an MCP server on the Arenametrix data structure for Fanalists clients, with dashboarding on top; first test on a Fanalists client on that structure before the end of December; see the plan https://docs.google.com/document/d/1JSfHKFxsejs_8G_YWhqKhapahua7ywzqvPi-xwM0WPs/edit

_Vision: ./vision.md · Updated 2026-12-03_
