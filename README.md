# Routine Planner

An independent student concept for an Indian men's hair-care brand, built for a placement interview.
**Independent concept project, not affiliated with Man Matters.** No logos or brand assets are used.

## What it is

Hair treatment takes about 5 months to show results, and many men quit midway because of cost.
Routine Planner asks two questions (your hair-loss stage and your monthly budget) and then:

- shows the **true total cost** of the whole course and the average per month;
- simulates month by month whether your budget keeps the routine going (green = covered, amber = gap);
- builds the cheapest **minimum effective routine** that keeps the core treatment going for the full course;
- tells you, calmly, the monthly budget you'd need if yours falls short, and suggests talking to a doctor about lower-cost options.

It is a budgeting aid, not medical advice. Prescription treatment is shown as "Doctor decides, cost not included" and is never part of any calculation.

> **Prices are as listed on manmatters.com on 1 Dec 2026 and may have changed since.** The CORE / SUPPORTING / OPTIONAL tags are illustrative, to be confirmed by the brand's doctors.

| Role | Product | Price (MRP) | One pack lasts |
|---|---|---|---|
| Core | Growmax 5% Minoxidil + Procapil, 60 ml | ₹699 (₹799) | 1 month (stated on the product page) |
| Core | Prescription treatment | Doctor decides, not included | |
| Supporting | Biotin Hair Gummies, 30 gummies | ₹549 (₹699) | 1 month (one a day) |
| Supporting | DHT Blocking Shampoo, 300 ml | ₹429 (₹499) | 2 months (assumption: washing 2 to 3 times a week) |
| Optional | Advanced Hair Serum, 30 ml (stages 2 and 3) | ₹649 (₹799) | 1 month (sold as a one-month pack) |

## Files

| File | What it does |
|---|---|
| `site.css` | Shared design system for every page: colour, spacing and radius tokens, named text styles, buttons, floating nav, footer, motion curve |
| `index.html` | Landing page: the problem, how the planner works, the case for the brand, FAQ |
| `landing.js` | Landing page behaviour: the hair strand visual, scroll reveals, tagline, mobile menu. Reads its numbers from `app.js` |
| `planner.html` | The planner itself: markup and CSS (including the print stylesheet) |
| `app.js` | The `DATA` object, the pure calculation functions, and the planner UI code |
| `404.html` | Page shown for a wrong link on Vercel, Netlify or GitHub Pages |
| `test.js` | Node tests, no dependencies |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |

No framework, no build step, no packages, no network calls.

## How to run

Double-click `index.html` for the landing page, or `planner.html` to go straight to the planner. Both work offline.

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
2. Upload all the files in this folder (`index.html`, `site.css`, `landing.js`, `planner.html`, `app.js`, `404.html`, `test.js`, `README.md`, `.nojekyll`) to the repository root, and commit to the `main` branch.
3. Go to **Settings > Pages**, set Source to **Deploy from a branch**, choose **main** and **/ (root)**, then Save.
4. Wait about a minute for the first deployment to finish.
5. Open the URL shown on the Pages screen: `https://<your-username>.github.io/<repo-name>/`.

It also works unchanged on Netlify or Vercel: drag the folder in as a static site, with no build command.

## How to edit DATA

Open `app.js`. Everything the app shows comes from the `DATA` object at the top.

- **Stages:** change `label` or `courseMonths` (an editable assumption about course length).
- **Products:** each has `id`, `name`, `role` (`"core"`, `"supporting"` or `"optional"`), `size`, `packPrice` (₹, selling price), `listPrice` (₹, MRP), `packLastsMonths`, `stages` (which stage numbers it applies to), `reason` (one line), and `needsDoctor`.
- Any product with `needsDoctor: true` is shown as "Doctor decides, cost not included" and left out of every calculation.
- `budget` sets the slider range; `resultsWindow` sets where the "results usually start to appear" marker sits.

- `priceSource` and `priceCheckedOn` are shown on the page and in the copied summary. Update the date whenever you update prices.

After editing, run `node test.js`. The spec checks run against the sample prices from the original brief, so they keep passing. The "Real catalogue" checks at the end use the live DATA: update their expected numbers when you change prices.

## How the numbers work

- **Total cost** = for each product, `max(0, ceil(months / packLastsMonths) - (1 if you already own a pack)) × packPrice`.
- **Simulation:** your budget is added at the start of each month; any product that has run out is bought if the balance allows (core first). A month is covered only if every product in the plan has supply.
- **Budget needed** = the smallest monthly amount (in ₹50 steps, up to ₹10,000) at which the minimum routine has no gaps.

Example with the 1 Dec 2026 prices, stage 2 (5 months): full routine ₹10,772 (about ₹2,154 a month); minimum routine ₹3,495 (₹699 a month), which needs a budget of about ₹700 a month to run without gaps.

## 60-second interview pitch

- **Problem:** Hair treatment takes about 5 months to show results, but many men quit in months 2 to 3, usually because of cost. They stop before anything works, then decide the products don't work.
- **Insight:** People don't quit because the monthly price is high. They quit because they never saw the total cost upfront, and the basket was bigger than it needed to be. Supplements and serums crowd out the one product that matters.
- **Solution:** Routine Planner. Two inputs, stage and budget. It shows the honest total for the full course, simulates month by month whether the budget holds, and builds the minimum effective routine that keeps the core treatment going until results appear. If the budget falls short, it says so calmly and points to a doctor for lower-cost options.
- **Trade-off:** A brand may worry that customers buy fewer add-ons. The bet is that fewer drop-outs mean more people see results, and results create trust, reviews and long-term customers worth more than one extra serum.
- **Next steps:** Validate stages and roles with the brand's doctors, keep prices in sync with the live catalogue, A/B test against the current cart to measure month-3 retention, and add reminders before each refill is due.

## Notes

- Prices were copied by hand from manmatters.com on 1 Dec 2026 and may have changed.
- The colour palette (steel navy, pale blue, green) is inspired by the brand's public website so the concept feels at home in a pitch. It uses no logo, brand fonts, images or copy, and stays labelled as an independent concept.
- Nothing here is medical advice. Your doctor's advice always comes first. Stop or change prescription medicines only with a doctor.
- Your choices are saved only in your own browser (localStorage), if it allows it. Nothing is sent anywhere.
