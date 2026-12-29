# Quant Shift Planner

A staffing app for a car factory. It shows which shifts are short of people today, what that does to the number of cars built, what it costs, and where people will be missing in the next eight weeks.

**Live demo:** https://quant-shift-planner.vercel.app/ (no login needed)

![Dashboard with the staffing of five shops and three shifts](docs/dashboard.png)

Quant AI Motors is an invented company for this demo, not connected to any real company or brand. All data is made up. There are no real people in it, only employee numbers.

## What it does

| Page | The question it answers |
|---|---|
| Dashboard | Which shifts are below their minimum today, and what needs a decision? |
| Productivity | How many cars can we build with the people we have, and which shop slows the line? |
| Outlook | Which shifts will be short in the next eight weeks? |
| Attendance | Who was present, sick or on vacation, how many hours did they work, and who is planned next? |
| Time off | What happens to the shift if I approve this vacation? |
| Documents | Which sick notes and training papers are missing or late? |
| Organization | Who reports to whom? |
| Pay and costs | What do five working days cost for each cost center? |

You can change things. Set someone to sick, and the staffing, the cars, the missing documents and the costs all follow. Each visitor sees only their own changes, and "Undo all my changes" removes them.

![Productivity page with the shop that slows the line](docs/productivity.png)

## How the numbers work

- Every car goes through all five shops, so a shift builds only as many cars as its weakest shop allows.
- A shift is short when fewer people are present than its minimum.
- The outlook takes the planned people, minus vacation, minus the average number of sick people of the last five working days. This is a simple rule, not a statistical forecast.
- Dates are live, in Berlin time. Weekends and public holidays in Brandenburg are left out.
- Labor cost is the yearly pay divided by 52, plus shift premiums, overtime and the employer share. Every assumption is listed on the page and can be challenged.
- Pay is shown for groups only, never for one person. Sickness is stored as a status, never with a reason.

**What is simplified:** there is no stock of half finished cars between the shops, and everyone in a shop counts the same. The invented last five working days move along with the calendar, so "today" shows the same numbers every day and there is always something to decide. There is no login, so this shows the idea and is not ready for real employee data.

## How it is built

- **Next.js, React and TypeScript** for the pages
- **tRPC** as the typed contract between the pages and the server, checked with Zod
- **Prisma and PostgreSQL** (Neon) for the shifts and the changes of each visitor
- **Tailwind CSS** for the design, **Vercel** for hosting

The invented employees and the original attendance are generated in `src/data`. The database holds the planned and minimum staffing, and what visitors change. A page combines both, like `COALESCE(change, original)` in SQL.

| Look here | For |
|---|---|
| `prisma/schema.prisma` | the tables |
| `src/server/router.ts` | everything a page may ask or save |
| `src/lib/productivity.ts` | cars, efficiency and suggested moves |
| `src/lib/costs.ts` | the cost rules |
| `src/lib/calendar.ts` | working days and public holidays |

![Outlook with the spare people of each shift for eight weeks](docs/outlook.png)

## Run it yourself

You need Node 24 and a PostgreSQL database. Create a file called `.env` with two lines:

```
DATABASE_URL="postgresql://..."
DIRECT_URL="postgresql://..."
```

Then run:

```bash
npm install
npx prisma migrate deploy
npx prisma generate
npx tsx prisma/seed.ts
npm run dev
```

## Who made it

Built by Mohammad Hussamuddin Arif, a data analyst in Berlin, together with Claude Code.
