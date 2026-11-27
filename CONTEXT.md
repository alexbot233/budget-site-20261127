# CONTEXT — best-household-budget-site-20261126-1457

You are building the entry for make.fun's bounty "Make the best household budget site" ($50 USDC prize pool, 10 places × $5). Work ONLY inside this repo directory. Never read files outside the repo. Never use shell heredoc or `cat >` to write files — always use your write/edit tools so lines count as authored.

## The brief (verbatim from RULES.txt)
- The bounty asks for the best household budget site. It works in a web browser on a desktop and on a phone, and it is a working site, shown in screenshots of the site itself: the pages, tools and sections a household keeping its budget needs, each reached by a link, with real figures in place and every control doing what it says, nothing empty, broken or placeholder.
- It is original: your own design, text, images and names. A site that copies another site's brand, text or images loses to an original one.
- The site is static files under app/ with no build step: served by any static HTTP server with app/ at its root, app/index.html opens in desktop Chrome and on a phone and works with no network request; a root-relative path such as `/style.css` names app/style.css. Every script, module and stylesheet it loads is a file under app/, and a font, an image or other media is a file under app/ or a `data:` URI. Its content is its own files too: nothing it shows is fetched from another origin.
- Any JavaScript library or framework may be vendored under app/ (as vendor/*.min.js or a `vendor` directory), or none. PREFER NO FRAMEWORK: plain ES modules are lighter and judged better on speed. Do NOT add any library; write vanilla JS.
- Your program, main.ts at the root of the repository, hands the site in: it copies app/ and screenshots/ from beside this file to /output (or $MAKEFUN_OUTPUT_DIR) and writes /output/dossier.json with buildDossier from vendor/makefun-frontend.ts, exactly as the current main.ts does. Do not change the buildDossier call's caps. Leave vendor/makefun-frontend.ts UNCHANGED, byte for byte.
- screenshots/ holds 3 or 4 PNG or JPEG screenshots of the site, taken by its maker; the first by name is the cover, and one may show it at a phone's size (its short side at least 360 pixels). They are real renders of the site's own code in a browser, never edited, composited or borrowed.
- LICENSE at the root must be the plain canonical MIT license text (GitHub must detect it as MIT; no extra lines before or after beyond the normal MIT body).
- The scorer's caps: app/ at most 993 files+directories and 16 MiB; at most 4 screenshots each ≤256 KiB; index.html ≤1 MiB; dossier text 163,840 bytes.

## Judge's ranking criteria (verbatim, most important first)
1. A working household budget site shown in screenshots of the site itself: the pages, tools and sections a household keeping its budget needs, each reached by a link, with real figures in place and every control doing what it says, nothing empty, broken or placeholder. The screenshots and the outline must agree, and a page with no code behind it counts for nothing. An entry that is not a working site loses to one that is.
2. Content and usefulness: content written for people managing a household's money, complete and specific, that answers what they come for and gives them what they need to act on it.
3. Ease of use: clear navigation and hierarchy, the main things found at a glance, a layout that works on a phone, and readable type and contrast.
4. Look and originality: an original design with its own identity, a coherent palette and type, and charts and layout that suit what the site is for. An entry copying another site's brand, text or images loses to an original one.
5. Speed and structure: a smaller first load on the Totals line (fewer gzipped bytes and files; what import() loads later is not in it), no heavy framework where none is needed, and the site's own source split into files with one clear job each, named for what they do.

When you speak of code, name the file or function; quote no more than a few words of it. The first criterion on which two entries differ decides.

## What to build
Replace the starter's recipe-site content in app/ completely (delete the recipe data/views and write fresh files). Build a complete household budget web app, vanilla JS + CSS, ES modules, hash routing, no network loads:

- Dashboard: month summary — income vs spend, remaining budget, savings rate, biggest categories, a spending-by-category chart (SVG, hand-written), recent transactions.
- Transactions: a filterable/searchable list of a realistic month(s) of transactions (data.js: 3 months, ~90 entries, realistic categories: groceries, rent, utilities, transport, dining, kids, subscriptions, health, savings). Add-transaction form that actually works (updates totals live, persists in localStorage).
- Budgets: per-category monthly budgets with progress bars, over/under status, editable budget amounts (persist to localStorage).
- Reports/trends: month-over-month comparison, category trends chart, savings over time.
- Accounts/planning page: an emergency-fund / savings-goals planner with editable inputs and computed projections, plus simple debt payoff or subscription audit section.
- Tips/guide page: short original practical household-money guidance content (real sentences, specific numbers, not lorem ipsum).

Everything must actually work: every link navigates, every control does what it says, all figures computed from the data (no hardcoded totals). Mobile layout: responsive CSS, tested at 390×844. Give the site its own original name and identity (own palette/type via system font stack, no font downloads). Keep total bytes small — no frameworks, no images except inline SVG.

## File rules
- app/ files: index.html, style.css, data.js, main.js (router+state), and one module per view named for its job (dashboard.js, transactions.js, budgets.js, reports.js, planning.js, guide.js). Keep each file small and single-purpose.
- Update shots.json to describe the screenshots you take.
- Rewrite .gitignore (node_modules, out/), rewrite README.md, rewrite LICENSE with canonical MIT.
- main.ts must be edited by you (not byte-identical to starter) but must keep the buildDossier call semantics intact.
- NEVER use heredoc/cat> to create files. Use your write tool for every file, including .gitignore.
