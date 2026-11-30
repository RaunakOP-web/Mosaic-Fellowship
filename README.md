# Routine Planner

An independent student concept for an Indian men's hair-care brand, built for a placement interview.
**Independent concept project, not affiliated with Man Matters.** No logos, no trademarks, no real prices.

## What it is

Hair treatment takes about 5 months to show results, and many men quit midway because of cost.
Routine Planner asks two questions (your hair-loss stage and your monthly budget) and then:

- shows the **true total cost** of the whole course and the average per month;
- simulates month by month whether your budget keeps the routine going (green = covered, amber = gap);
- builds the cheapest **minimum effective routine** that keeps the core treatment going for the full course;
- tells you, calmly, the monthly budget you'd need if yours falls short, and suggests talking to a doctor about lower-cost options.

It is a budgeting aid, not medical advice. Prescription treatment is shown as "Doctor decides, cost not included" and is never part of any calculation.

> **All prices are SAMPLE prices. Replace them with real prices.** The CORE / SUPPORTING / OPTIONAL tags are illustrative, to be confirmed by the brand's doctors.

## Files

| File | What it does |
|---|---|
| `index.html` | Markup and CSS (including the print stylesheet) |
| `app.js` | The `DATA` object, the pure calculation functions, and the UI code |
| `test.js` | Node tests, no dependencies |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |

No framework, no build step, no packages, no network calls.

## How to run

Double-click `index.html`. That's it; it opens in your browser and works offline.

(Optional) serve it locally instead:

```
python3 -m http.server 8000
```

then open http://localhost:8000.

Run the tests (needs Node.js):

```
node test.js
```

## Deploy free on GitHub Pages

1. Create a new public repository on GitHub (for example `routine-planner`).
2. Upload all the files in this folder (`index.html`, `app.js`, `test.js`, `README.md`, `.nojekyll`) to the repository root, and commit to the `main` branch.
3. Go to **Settings > Pages**, set Source to **Deploy from a branch**, choose **main** and **/ (root)**, then Save.
4. Wait about a minute for the first deployment to finish.
5. Open the URL shown on the Pages screen: `https://<your-username>.github.io/<repo-name>/`.

It also works unchanged on Netlify or Vercel: drag the folder in as a static site, with no build command.

## How to edit DATA

Open `app.js`. Everything the app shows comes from the `DATA` object at the top.

- **Stages:** change `label` or `courseMonths` (an editable assumption about course length).
- **Products:** each has `id`, `name`, `role` (`"core"`, `"supporting"` or `"optional"`), `packPrice` (₹, sample), `packLastsMonths`, `stages` (which stage numbers it applies to), `reason` (one line), and `needsDoctor`.
- Any product with `needsDoctor: true` is shown as "Doctor decides, cost not included" and left out of every calculation.
- `budget` sets the slider range; `resultsWindow` sets where the "results usually start to appear" marker sits.

After editing, run `node test.js`. The cost tests assume the sample prices, so they will fail when you change prices. That's expected: update the expected numbers in `test.js` to match.

## How the numbers work

- **Total cost** = for each product, `max(0, ceil(months / packLastsMonths) - (1 if you already own a pack)) × packPrice`.
- **Simulation:** your budget is added at the start of each month; any product that has run out is bought if the balance allows (core first). A month is covered only if every product in the plan has supply.
- **Budget needed** = the smallest monthly amount (in ₹50 steps, up to ₹10,000) at which the minimum routine has no gaps.

Example with sample prices, stage 2 (5 months): full routine ₹9,800 (about ₹1,960 a month); minimum routine ₹1,800 (about ₹360 a month). Because the first bottle is bought in month 1, keeping the minimum routine gap-free needs about ₹900 a month, or about ₹250 if you already own a bottle.

## 60-second interview pitch

- **Problem:** Hair treatment takes about 5 months to show results, but many men quit in months 2 to 3, usually because of cost. They stop before anything works, then decide the products don't work.
- **Insight:** People don't quit because the monthly price is high. They quit because they never saw the total cost upfront, and the basket was bigger than it needed to be. Supplements and serums crowd out the one product that matters.
- **Solution:** Routine Planner. Two inputs, stage and budget. It shows the honest total for the full course, simulates month by month whether the budget holds, and builds the minimum effective routine that keeps the core treatment going until results appear. If the budget falls short, it says so calmly and points to a doctor for lower-cost options.
- **Trade-off:** A brand may worry that customers buy fewer add-ons. The bet is that fewer drop-outs mean more people see results, and results create trust, reviews and long-term customers worth more than one extra serum.
- **Next steps:** Validate stages and roles with the brand's doctors, plug in real prices and pack sizes, A/B test against the current cart to measure month-3 retention, and add reminders before each refill is due.

## Notes

- All prices are sample prices, not real ones.
- The colour palette (steel navy, pale blue, green) is inspired by the brand's public website so the concept feels at home in a pitch. It uses no logo, brand fonts, images or copy, and stays labelled as an independent concept.
- Nothing here is medical advice. Your doctor's advice always comes first. Stop or change prescription medicines only with a doctor.
- Your choices are saved only in your own browser (localStorage), if it allows it. Nothing is sent anywhere.
