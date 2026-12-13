# Claude Code Guidelines for Pathfinder Framework

A universal framework for building interactive education pathfinders. Currently includes University and Bootcamp pathfinders.

## Architecture Overview

```
pathfinder/
├── index.html              Router (redirects to pathfinder subdirectories)
├── framework.js            Shared framework (CSS, loaders, state, UI builders)
├── state-names.json        Shared: US state abbreviations → full names
├── university/             University Pathfinder (full-featured)
│   ├── index.html
│   ├── config.js
│   ├── helpers.js
│   ├── renderers.js
│   └── data/ (careers, countries, universities, insights, etc.)
├── bootcamp/              Bootcamp Pathfinder (minimal test case)
│   ├── index.html
│   ├── config.js
│   ├── helpers.js
│   └── data/ (bootcamps, selector options, etc.)
└── sidehustle/            Side Hustle Pathfinder (Knowledge × Pathways synthesis)
    ├── index.html
    ├── config.js
    ├── helpers.js
    ├── renderers.js
    └── data/ (knowledge domains, pathways, insights, etc.)
```

**Design Pattern:** Each pathfinder is independent but shares the framework. The root index.html router uses URL hash to navigate between them.

## Git Workflow (Safety First)

### Before Making Changes
- Always run `git status` to confirm working tree state
- Review `git log --oneline -5` to understand recent changes
- If making risky edits, create a feature branch first

### After Completing Work
- Test the code to ensure syntax is valid and nothing is broken (no need to open in browser)
- Increment `const VERSION` at the top of `university/helpers.js` (PATCH for bugs, MINOR for features, MAJOR for redesigns). Data fetches add `?v=VERSION` so a release skips stale cached JSON; keep the line above the loader calls, or the first fetches go out with an empty version
- Commit with message that includes: version number and file size
- **Tell the user: the new version number and file size** so they can test locally
- **Update documentation:** After each action, evaluate what was learned and what patterns need documenting:
  - Add/update CLAUDE.md sections if new patterns emerged or existing patterns proved valuable
  - Create/update memory files for feedback, patterns, or project state that will be relevant in future conversations
  - Always commit documentation updates atomically with the work they document
- DO NOT push to GitHub unless user explicitly asks — keep it clean for testing

Never use `--force` or `--no-verify` without explicit user approval

### Protecting Against Data Loss
- Always commit atomically: one logical change per commit
- Keep commits small enough to review and understand
- If uncertain about a file's state, read it first before editing
- When editing files previously modified in this session, check git status first
- Tag important milestones with `git tag` if needed for recovery

### Dangerous Operations (Ask Before Doing)
- Force push (`git push --force`)
- Hard reset (`git reset --hard`)
- Rebase on main
- Amending published commits
- Destructive file operations (`rm -rf`, etc.)

## State Management & Local Storage (Critical for Multi-Tab Apps)

**When adding a new selector, input field, or user choice to any tab, follow these 3 steps or selections won't persist:**

1. **Add to `saveState()` function** — Include new field in the stateToSave object that gets saved to localStorage
   ```javascript
   const stateToSave = {
     cats: S.cats,
     cost: S.cost,
     pgPriority: S.pgPriority,  // ← Add any new selector here
     // ... rest of fields
   };
   localStorage.setItem('univPathfinderState', JSON.stringify(stateToSave));
   ```

2. **Add to `loadState()` function** — Restore from localStorage on page load (add special handling if needed)
   ```javascript
   if(saved) {
     const state = JSON.parse(saved);
     Object.assign(S, state);  // Copies all fields including pgPriority
   }
   ```

3. **Add to `renderDiscoveryPills()` function** — Sync visual state (pill active state, selector value, etc.) with S after load
   ```javascript
   // For selector: restore which option is selected
   document.querySelectorAll('[data-q="pgPriority"] .pill').forEach(p => {
     if(S.pgPriority === p.textContent) p.classList.add('on');
     else p.classList.remove('on');
   });
   ```

**Navigation between tabs:**
- Use `go('tabName')` function to navigate: `go('discover')`, `go('costs')`, `go('postgad')`
- Next/Back buttons should call `go()` with the next tab name
- Tab names in HTML: `<div id="discover">`, `<div id="costs">`, `<div id="postgad">`
- Current active tab is tracked in `currentTab` variable

**Checklist for new selectors/inputs:**
- ✅ Added to S object initialization
- ✅ Added to saveState()
- ✅ Added to loadState() (if special handling needed)
- ✅ Added to renderDiscoveryPills() or equivalent sync function
- ✅ Toggle/click handlers call saveState()
- ✅ Next/Back buttons route to correct tabs via go()

**Critical: Multi-Tab Selector Sync Pattern**

When the same selector appears on multiple tabs (e.g., "motivations" on both Discover and Careers tabs), you **must** call `renderDiscoveryPills()` after any state change to keep visual state synchronized:

```javascript
function pick1(q, el) {
  // Update visual state
  document.querySelectorAll(`[data-q="${q}"] .pill`).forEach(o => o.classList.remove('on'));
  el.classList.add('on');

  // Update S state based on selector type
  if (q === 'motivations') S.motivations = el.textContent;
  else if (q === 'cost') S.cost = el.textContent;
  // ... etc

  saveState();
  renderDiscoveryPills();  // ← CRITICAL: sync visual state across all tabs
  renderInsights();
}
```

**Why this matters:** If a selector like "motivations" appears on the Discover tab AND the Careers tab, clicking it on one tab will update S but not automatically update pills on the other tab. Without calling `renderDiscoveryPills()`, users see stale visual state when switching tabs. This pattern fixes that by re-syncing all pill states to match the S object.

## Documentation as First-Class Work

**Documentation updates are not optional cleanup — they are part of the workflow.** After every significant action or learning, update CLAUDE.md and memory files immediately:

**When to update CLAUDE.md:**
- New patterns discovered that will recur (e.g., data externalization, carousel behavior, character encoding)
- Existing patterns proved valuable and need emphasizing
- Lessons learned from failures or unexpected behavior
- New helper functions or code structures that others need to know about
- File size, architecture, or project state changes worth preserving

**When to create/update memory files:**
- **Feedback:** User corrects or confirms an approach — save what worked and why
- **Patterns:** Reusable solution discovered (e.g., "5-step data externalization process")
- **Project state:** Current known-good version, pending features, architecture milestones
- **Reference:** Where to find information in external systems (Linear, Grafana, docs, etc.)

**How to do it:**
- After completing work, spend 2-3 minutes asking: "Did we learn anything? Do any existing patterns need updating? Is there state future-me should know?"
- If yes, update CLAUDE.md and/or memory files
- Commit documentation changes atomically: `git add CLAUDE.md memory/*.md && git commit -m "..."`
- This takes ~5 minutes per session and saves hours in future conversations

**Why this matters:** Each time you return to the codebase, memory files bootstrap context in seconds instead of re-deriving patterns from scratch. CLAUDE.md accumulates institutional knowledge so the same lessons don't get re-learned.

## Code Changes
- Default to small, focused edits over large refactors
- Prefer editing existing files to creating new ones
- No unnecessary comments—only when the "why" is non-obvious
- Don't add error handling for impossible scenarios

## Testing & Verification
- Verify code syntax is valid (no JSON errors, missing brackets, etc.)
- Test changes to ensure nothing is broken (validate with linters, parsers, etc.)
- Only commit after verification passes
- No need to open in browser unless diagnosing a visual issue

## Project Workflow

**Development Cycle:**
1. Edit pathfinder files (`config.js`, `helpers.js`, `renderers.js`, `data/*.json`, or framework-shared files)
2. Test in browser: navigate to `localhost:8000/university/` or `localhost:8000/bootcamp/`
3. Verify syntax is valid (JSON files parse, no JS errors in console)
4. Commit with semantic version in message (if version is tracked)
5. Push to GitHub when ready to deploy

**Adding a New Pathfinder:**
- Create new directory: `mkdir {name}`
- Copy structure from bootcamp (minimal) or university (full-featured)
- Update root `index.html` router to recognize new pathfinder hash
- Deploy

## Versioning (Semantic)

**Include version number in commit messages using these rules:**
- **PATCH** (v1.5.0 → v1.5.1) — Bug fixes, text updates, UI tweaks, small improvements
- **MINOR** (v1.5.x → v1.6.0) — New features, meaningful functionality additions, new content sections
- **MAJOR** (v1.x.x → v2.0.0) — Complete redesign, major architecture changes

The version badge (bottom right of header) is displayed if `window.VERSION` is set by the pathfinder. GitHub Pages can take 30–60 seconds to update.

## Code Quality Guidelines

### 1. Syntax Correctness (Critical)
- Before committing, verify the code is syntactically valid (no missing braces, quotes, brackets, JSON errors)
- Test thoroughly in browser—don't leave syntax errors for manual fixing
- Validate JSON files before committing: `cat data/*.json | jq . >/dev/null`
- When adding JavaScript, validate object literals and function syntax carefully
- If uncertain, run through a JS linter mentally or test in browser console

### 2. Data Integrity & Bloat Prevention
- Avoid duplicate data structures; check existing data before adding new entries
- When adding countries, regions, or similar lists, scan the file for existing references
- Reuse existing data objects instead of creating parallel structures
- Previous issue: Added countries caused 10x file growth due to unintended duplication

### 3. Content for Students
- Target audience: students with no career, finance, or university experience
- **Avoid jargon**. Explain complex terms simply (e.g., "scholarship = free money" not "grant eligibility matrices")
- **Be encouraging & realistic**. Don't overwhelm with options; guide with clear comparisons
- Every heading, explanation, and tooltip should be understood by someone with zero background knowledge
- Test content clarity: would a first-time reader understand this without Googling?
- In sentences, write "the United States", "the United Kingdom", "the Netherlands" (Insights `name()`, Transition breakdown `the()`, Deep Dive headings "Studying in / Key Decisions for / Resources for" via `the()` in `renderPath`); table headers and pills keep the bare name

### 4. Mobile Responsiveness (Non-Negotiable)
- **Desktop/Landscape** (min-aspect-ratio: 1/1.2): Display tables
- **Mobile Portrait** (max-aspect-ratio: 1/1.2): Display carousel cards
- Carousels use **CSS scroll-snap** with **JavaScript enhancement** for drag/touch/momentum behavior
  - CSS: `scroll-snap-type: x mandatory` on container, `scroll-snap-align: start` on cards
  - JS: Handles mouse drag, touch swipe, momentum detection, and snap-to-card (see `initCarousel()`)
  - **Do not remove or disable the JavaScript carousel logic**—it fixes poor native scroll-snap behavior
- Cards must be exactly `100vw - 24px` width (or `100vw - 4px` for narrow cards)
- Test on actual mobile device (portrait & landscape) before committing
- **Never sacrifice mobile experience for desktop convenience**

### 5. Code Reuse & Helper Functions
- `buildCarouselHTML(rows, columnKeys, columnLabel, carouselId)` — Use this to build carousel HTML
- `initCarousel(carouselId)` — Must be called after rendering to enable drag/touch/snap behavior
- Look for existing helpers before creating new table/carousel code
- **Don't repeat code patterns**—factor out into helper functions
- When creating UI for similar data, check what rendering functions already exist
- Minimize file size: every KB counts in the final deliverable

### 6. Insights System (University: one story in five chapters, v1.32.0)

The Insights tab reads the student's choices from every earlier tab as **one plan**. Its job is to surface what isn't obvious from those tabs: how choices interact. It is not a place to repeat facts the earlier tabs already show (pay ranges, tuition, school counts, a country's aid rules).

**Structure** (`buildInsightChapters()` + `renderInsights()` in renderers.js):
1. What you're looking for: motivations, how much cost matters
2. What you'll study: careers, willingness to study past a bachelor's
3. Where you'll study: countries, citizenship, languages
4. How you'll pay: funding sliders, amount to borrow, repayment
5. After you graduate: where the student wants to live and work

Each chapter = a **narrative lead-in** (`narr[key]`, one or two sentences that interpret the choices, with `makePill()` highlights) followed by its insights. Chapter headings are unnumbered (v1.32.1). A chapter with no narrative and no insights is skipped; one with no insights shows only its narrative (no filler). The page ends with "The bottom line": the pro and the conflict/con with the highest `weight`.

**Insight types & emoji:** `pro` ✅ green `var(--ok)`; `neutral` ℹ️ gray `var(--tx2)`; `con` ⚠️ orange `var(--warn)`; `conflict` 💥 red `var(--bad)` (two choices directly contradict, e.g. "only a bachelor's" × a career that requires a PhD). Shown as cards (`renderInsightItem`) with a coloured left border, ordered pro → neutral → con → conflict. One layout for desktop and mobile (stacked cards, no table/carousel).

**Adding an insight:** `add(chapter, type, title, msg, next, tags, weight)` inside `buildInsightChapters()`. `add` puts the emoji at the start of `msg` and capitalises it; titles have no emoji. `next` = what eases the concern or what to do (shown under the message). `tags` = careers/countries it applies to. `weight` (default 1) ranks it for the bottom line: 2 for money problems/strengths (budget, loan share), 0.5 for motivation-fit lines.

**Rules:**
- ✅ Every insight compares **two or more choices** (e.g. motivation × career pay, postGrad × degrees, languages × teaching language, debtYrs × repayment slider, vision × citizenship × study country). A fact about one choice belongs on its own tab
- ✅ **Each insight appears once** and names the careers or countries it covers (group them: "Sweden and Germany ...", not one line per country)
- ✅ Put an insight in the chapter where its deciding choice was made (debt vs pay → "How you'll pay"; budget shortfall → "After you graduate", or "What you're looking for" when financial security is a stated goal)
- ✅ Money figures come from the same engines as the other tabs: `calculateCostData` (Costs) and `afterGradBudget(career, studyCountry, monthlyDebt)` (Transition tab; both use `workBudget(career, workCountry, monthlyDebt)`). Funding comes from `insightFunding()` (slider values, saved state as fallback). Thresholds are relative to the student's own pay (money left ≥ 25% / < 10% of take-home; loan payment > 10% of take-home, a common rule of thumb), never fixed dollar amounts
- ✅ Motivation × career field uses insights.json `careersDrives` (keyed by field name, `DRIVE_FIELD` maps career category keys to them); only motivations in `DRIVE_TEXT` are checked this way. Financial security uses the budget instead
- ✅ **Citizenship decides work and aid rights, not where you study.** EU free movement applies to EU/EEA citizens only; US/other students get the country's graduate permit (`GRADUATE_ROUTE`, countries.json `postGradOpportunities`; reviewed Dec 2026). The UK, Norway and Switzerland are not EU
- ✅ No invented rankings or figures ("strong market", made-up earnings, payback years). Pay, growth, degrees, licensing and portability come from careers.json; program availability from `countSchoolsForCareer()`
- ❌ Don't restate the student's answers without interpreting them, and don't add generic advice that would show for everyone
- ❌ Don't confuse `con` (a choice has a downside) with `conflict` (two choices contradict)

Removed in v1.32.0: the Interest Alignment / Career Fit / Country Fit / Country & Cost Fit tables, `generateNarrativeParagraph`, `generateConflictInsights`, `generateSelectionInsights`, the per-country scholarship text (`scholMap`; the Scholarships tab covers it), the Career ROI line and `computeCountryCostResults` (duplicate of `calculateCostData`). `renderInsightsTable` / `formatInsightItem` still exist in framework.js for the other pathfinders.

## 7. Data Externalization & Field Naming

**Lessons from COUNTRIES and CAREERS migrations:**

When externalizing data structures into external JSON files (countries.json, careers.json), follow these patterns to prevent data corruption and maintain consistency:

**Field Naming Rules:**
- ✅ Use **full, human-readable field names** in external JSON: `salaryUS`, `portability`, `licensing`, `costUS`, not `sUS`, `port`, `lic`, `cUS`
- ✅ Keep abbreviated names ONLY for nested cost-breakdown objects (e.g., `costBreakdown.tui`, `costBreakdown.room`) where they're documented and stable
- ⚠️ **Rename all field references in code** — don't just update the data file. Search for all abbreviated field names in: rendering functions, insights generation, debug functions, filter/analysis code

**Helper Function Pattern (Required for all external data):**
Each externalized data source needs these function types:
1. **Query helpers** — `getCountryName(code)`, `getSub(careerName)` — safe getters with null checks
2. **Category helpers** — `getCategorySubjects(catKey)`, `getCategoryField(catKey, fieldName)` — for grouped data
3. **Validation helpers** — `validateCountrySchema()`, `validateAllCountries()` — ensure data integrity on load
4. **Debug helpers** — `debugCountry(code)`, `debugCareer(name)` — console output for testing

**Async Loading Safety:**
- Declare `let DATA_LOADED = false` at module scope
- Set to `true` in the async loader after successful fetch and Object.assign()
- Add null-safe fallbacks in all entry functions: `const data = window.CAREERS || {};` (prevents crashes before load completes)
- Never rely on `window.OBJECTNAME` without a fallback — async load may not be complete yet
- **Race condition warning:** Initialization that depends on async data (e.g., `initDiscover()` needs CAREERS) must wait for `_LOADED` flag. Wrap in async function with polling loop: `while (!CAREERS_LOADED) await new Promise(r => setTimeout(r, 10));` before calling dependent code

**Field Name Audit Checklist (Before shipping):**
1. Search code for all abbreviated field names used in your data (e.g., `\.sUS`, `\.port`, `\.lic`)
2. Check **rendering functions** — especially table/carousel builders (they access fields from database)
3. Check **insights generation** — insights may use fields for analysis (e.g., salary-based pros/cons)
4. Check **debug functions** — console output functions might use old field names
5. Check **filter/analysis functions** — any code that evaluates career/country data
6. Verify all field accesses go through **helpers**, not inline data access (except nested cost-breakdown)
7. Test actual UI to ensure no "—" (missing value) placeholders

**Derived/Computed Data (Reference data keyed by primary data):**
When externalizing reference data that's keyed by external data (e.g., DEMAND_MAP keyed by career names):
- ✅ **Merge into the parent structure** if the reference is always accessed through the parent (e.g., DEMAND_MAP → careers.json as `demand` field per career)
- ✅ **Write helper function to derive** if the data is sparse or needs computation (e.g., `getDemandForCat(key)` averages subcareers' demand percentages)
- ✅ **Handle missing data gracefully** — use null checks and fallback display values (e.g., demandCell(d) returns '—' if d is null)
- ❌ Don't create separate JSON files for lookup tables that are always accessed via primary keys — merge them instead

**Common Pitfalls:**
- ❌ Keeping fallback to embedded data (`window.CAREERS || CATS`) — masks incomplete refactoring
- ❌ Mixing abbreviated and full field names in same codebase — causes silent failures
- ❌ Leaving `const CATS = {...}` embedded "just in case" — defeats purpose of externalization
- ❌ Forgetting `Object.assign(COUNTRIES, data)` in async loader — data loads but isn't accessible
- ❌ Creating separate reference JSON files instead of merging into parent structure — bloats file count and complicates async loading

## Building a New Pathfinder From Scratch

**Use this checklist to create a new pathfinder (e.g., bootcamp, internship) with minimal boilerplate:**

### Step 1: Create Directory Structure
```
pathfinder/{name}/
├── index.html          (minimal wrapper, loads framework)
├── config.js           (pathfinder config with header + selectors + tabs)
├── renderers.js        (tab-specific render functions)
├── helpers.js          (data query, formatting, validation functions)
└── data/
    ├── header-images.json
    ├── selector-options.json
    └── {other-data}.json
```

### Step 2: Create config.js
```javascript
const {name}PathfinderConfig = {
  id: '{name}',
  name: '{Display Name}',
  description: '...',

  // Generic header component
  header: {
    title: '{title}',
    subtitle: '{subtitle}',
    imagesFile: 'header-images.json',
    enableMusic: true
  },

  // Generic discovery selectors
  selectors: [
    { id: 'selector1', label: 'Select one', title: '...', description: '...' },
    { id: 'selector2', label: 'Select One or More', title: '...', description: '...' },
    // ...define all discovery questions
  ],

  // Tab definitions
  tabs: [
    { id: 'discover', label: 'Discover' },
    { id: 'results', label: 'Results' },
    // ...define tabs specific to this pathfinder
  ],

  // State fields to persist
  stateFields: [
    'selector1', 'selector2', // discovery selectors
    'tab1Field', 'tab2Field', // other state
    // ...all fields that should persist in localStorage
  ],

  // Data sources (loaded async before rendering)
  dataSources: {
    data1: 'data1.json',
    data2: 'data2.json',
    // ...all JSON files needed by this pathfinder
  },

  // Tab renderers (optional, for tabs that render dynamically)
  renderersForTab: {
    'results': () => { if (window.renderResults) window.renderResults(); }
  }
};

window.{name}PathfinderConfig = {name}PathfinderConfig;
window.PATHFINDER_CONFIG = {name}PathfinderConfig;
```

### Step 3: Create index.html
```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>{Display Name}</title>
  <script src="../../framework.js"></script>
  <style>
    /* Framework CSS is injected by framework.js */
    /* Add pathfinder-specific styles here */
  </style>
</head>
<body>
  <div class="ctr">
    <!-- Header is built dynamically by buildHeader() -->
    <div id="header-container"></div>

    <!-- Tabs -->
    <div class="tabs">
      <button class="tb on" onclick="go('discover')">Discover</button>
      <button class="tb" onclick="go('results')">Results</button>
      <!-- ...one button per tab -->
    </div>

    <!-- Tab panels -->
    <div class="pan on" id="discover">
      <!-- Discovery selectors are built dynamically by buildSelectors() -->
      <div class="bg">
        <button class="btn br pos-center" onclick="startOver()">Reset</button>
        <button class="btn bp pos-right" onclick="go('results')">Next</button>
      </div>
    </div>

    <div class="pan" id="results">
      <!-- Results tab content -->
      <div id="results-content"></div>
      <div class="bg">
        <button class="btn bs pos-left" onclick="go('discover')">Back</button>
        <button class="btn br pos-center" onclick="startOver()">Reset</button>
      </div>
    </div>
  </div>

  <script src="config.js"></script>
  <script src="renderers.js"></script>
  <script src="helpers.js"></script>
  <script>
    // Framework.js handles initialization:
    // 1. Loads all data files (async)
    // 2. Calls buildHeader(config.header)
    // 3. Calls buildSelectors(config.selectors)
    // 4. Calls renderPathfinderTab('discover')
    // 5. Calls loadState()
  </script>
</body>
</html>
```

### Step 4: Create data/header-images.json
```json
{
  "images": [
    "https://images.unsplash.com/...",
    "https://images.unsplash.com/...",
    // ...14 image URLs
  ]
}
```

### Step 5: Create data/selector-options.json
```json
{
  "selector1": ["Option A", "Option B", "Option C"],
  "selector2": ["Choice 1", "Choice 2", "Choice 3"],
  // ...all selectors and their options
}
```

### Step 6: Create renderers.js
```javascript
function renderResults() {
  // Render results based on S (state object)
  // Called when 'results' tab is shown
}

// Add renderPathfinderTab override if tabs differ from default
function renderPathfinderTab(id) {
  if (id === 'discover') {
    // Nothing needed—framework handles it
  } else if (id === 'results') {
    renderResults();
  }
}
```

### Step 7: Create helpers.js
```javascript
// Query helpers
function getDataById(id) {
  // Return data from window.DATA_1, window.DATA_2, etc.
}

// Formatting helpers
function formatData(value) {
  // Convert value to display format
}

// State management (framework provides saveState/loadState)
```

### Checklist Before Launch
- ✅ config.js defines header, selectors, tabs, stateFields, dataSources
- ✅ index.html has `<div id="header-container"></div>` and tab structure
- ✅ data/header-images.json has 14 images
- ✅ data/selector-options.json has options for all selectors
- ✅ renderers.js implements tab-specific rendering
- ✅ helpers.js provides query/format functions
- ✅ All data files are listed in config.dataSources
- ✅ All state fields are listed in config.stateFields
- ✅ Tested in browser: header renders, selectors render, state persists

---

## Key Files & Functions

### Framework Files (Shared)
- `framework.js` — Universal boilerplate: CSS, data loaders, state management, UI builders
  - Contains: header carousel, tab system, pill selectors, table rendering, carousel initialization, async data coordination
  - Each pathfinder loads this once via `<script src="../framework.js"></script>`
  - Provides: `buildHeader()`, `buildSelectors()`, `go()`, `saveState()`, `loadState()`, `initCarousel()`, etc.

- `index.html` (root) — Router that redirects based on URL hash
  - `localhost` → redirects to `/university/` (default)
  - `localhost#bootcamp` → redirects to `/bootcamp/`
  - Simple: just 16 lines of HTML

### Pathfinder Files (Per Pathfinder)
Each pathfinder (university, bootcamp) contains:
- `config.js` — Pathfinder configuration: header settings, selectors, tabs, state fields, data sources
  - Defines: `selectors` array, `tabs` array, `stateFields`, `dataSources` mapping
  - Framework uses this to build the UI dynamically

- `helpers.js` — Domain-specific functions: data queries, formatting, validation
  - Query helpers (e.g., `getSub()`, `getCountryName()`)
  - Formatting helpers (e.g., `formatMoneyRange()`, `formatEducationSummary()`)
  - Validation & debug helpers

- `renderers.js` (optional) — Tab-specific rendering logic
  - Only needed for tabs that require custom rendering (not generated by framework)
  - Provides: `renderResults()`, `renderInsights()`, etc.

- `index.html` — Minimal template that loads framework + config
  - Contains: tab buttons, tab panels (div containers)
  - Framework dynamically builds: header, selectors, content
  - Size: ~40KB (university), ~1.5KB (bootcamp)

- `data/*.json` — Pathfinder-specific data files
  - **University pathfinder:**
    - `careers.json` — Career categories and 66 subcareers with normalized schema
    - `countries.json` — Country data (13 countries)
      - **Deep Dive country text fact-checked against official sources 2026-12** (application routes and deadlines, US entry rules incl. AP exam requirements in DE/CH/IT/NO, FAFSA eligibility, NL Scholarship rename, Ireland direct application vs CAO, replaced dead links). `keyLinks()` shows only each country's own funding `links` (no merge with Resources; the box is hidden when empty); "EU/EEA" is explained once by a note in `renderPath`. `info()`/`keyLinks()` are defined once, near `fmt()`
      - `costBreakdown.tui` = non-EU rate (what a US citizen pays); `costBreakdown.tui_eu` = EU/EEA rate, only where different. `getCountryCostTuition()` picks by `S.citizen`. 0 means free; don't use `|| null` on it
      - `costSource` = `{url, asOf}` for the tuition figures; update `asOf` when you refresh them
      - `costBreakdown` living parts (Dec 2026): `room` = housing + food, `books`, `personal` = everything else (leisure, insurance, phone), `travel` = local transport; Costs tab total = tui + all four. `livingSource` = `{url, asOf, basis}` for them, and `basis` says exactly what was counted. Method: one yearly total from the government/university figure (monthly × 12 where monthly), converted at the ECB reference rates of 2026-12-11 (USD per unit: EUR 1.0820, GBP 1.2957, SEK 0.0959, NOK 0.1009, DKK 0.1447, CHF 1.1638, CAD 0.6970), then split in the country's old room/books/personal/travel proportions (rounded: $100, books $10). US and Netherlands use the source's own breakdown (College Board 2025-26 public four-year on-campus: 13,900/1,330/2,430/1,380; Nibud 2024). Figures: UK GBP 1,203/mo (Home Office visa rule, outside London, ×12), Germany EUR 992/mo (DAAD), Sweden SEK 10,656/mo (Migrationsverket 2026), Norway NOK 170,368/yr (UDI), Canada CAD 23,448/yr (IRCC, from 2026-09-01), France EUR 867/mo (Campus France/Kantar 2022 survey), Italy EUR 10,179.85/yr (visa rule 2026-27), Spain EUR 900/mo (midpoint of Univ. Carlos III Madrid's 600–1,200), Denmark DKK 89,112/yr (SIRI 2026), Ireland EUR 10,000/yr (Immigration Service), Switzerland CHF 23,000/yr (midpoint of ETH Zurich's 20,000–26,000). Visa amounts are minimums, so real costs can be higher. Refresh yearly and update `asOf`
      - **One exchange rate set everywhere:** tuition (`tui`, `tui_eu`, the `~$` figures in `tuition`/`tuitionNote`/`faqs`/`merit`/`free`), school fees in universities.json, build_eu.py `FX`, build_ca.py's Canadian tuition and careers.json EU costs all use the same ECB 2026-12-11 rates as the living costs (v1.28.3; before that tuition used ~1.15 USD/EUR). Check them with `https://data-api.ecb.europa.eu/service/data/EXR/D.USD+GBP+SEK+NOK+DKK+CHF+CAD.EUR.SP00.A?lastNObservations=1&format=csvdata` (units per EUR; USD per X = USD/EUR ÷ X/EUR). When you refresh the rates, refresh all of these together. **Every amount shown to students is in US dollars** (v1.29.4): text in countries.json and renderers.js gives only the $ figure, converted at these rates (rounded to $10 under $1,000, else $100); native-currency amounts stay only in `livingSource.basis` (the source record, not displayed) UK school fees in universities.json ($38k typical) are separate estimates, not conversions
      - **After-graduation living cost** (Transition tab, Deep Dive budgets) = `getMonthlyLivingCost(code)` = countries.json `livingAfterGrad.monthly` (USD/month; `url`, `asOf`, `basis` record the source). It is NOT the student budget in `costBreakdown` (Costs tab only); before v1.30.0 it was, which gave a graduate $1,476/mo in the US. Method (Dec 2026): average spending of one-person households from national surveys, raised by consumer-price inflation to late 2026, converted at the ECB rates. US: BLS CE 2025 one-person ($50,479 minus $4,615 insurance/pensions; includes health insurance; CPI +4.4%). UK: ONS Family Spending FYE2025 A23 non-retired one person (GBP 446.90/wk; CPIH +7.9%). Canada: StatCan 11-10-0224-01, 2023 one-person total current consumption (CAD 44,074; CPI +8.5%). Switzerland: FSO HABE 2022-24 single under 65 (CHF 3,618.60/mo + CHF 396 compulsory health insurance; HICP +3.4%). EU countries and Norway: Eurostat hbs_exp_t134 2020, hhcomp A1, PPS_HH converted to EUR with that country's EUR_HH/PPS_HH ratio from hbs_exp_t111 (includes imputed rent, which approximates what a renter pays), HICP 2020 to Oct 2026 (prc_hicp_minr). Sweden has only a 2015 wave (HICP +34.3%). Results: US 3,990; UK 2,710; Canada 2,780; Switzerland 4,830; Germany 2,520; France 2,290; Italy 2,350; Spain 2,120; Netherlands 3,060; Denmark 2,970; Ireland 3,170; Norway 3,820; Sweden 2,830. These are averages across all ages (US one-person mean age 57.5), so young graduates often spend less; the row's note says so
      - **Taxes after graduation** (Transition tab) = `getTaxRate(code, salaryUSD)` (helpers.js) from countries.json `taxOECD` = OECD Taxing Wages 2025 (`OECD.CTP.TPS,DSD_TAX_WAGES_COMP@DF_TW_COMP`, measure AV_RITEESSC = income tax + employee social contributions as % of gross; household S_C0 = single, no children; points AW67/AW100/AW167, the only ones published; `avgWageUSD` = GEBT at AW100 at the ECB rate). Linear between points, 67-100 slope continued below 67%, flat above 167%. Includes state/local income tax (US 16.66% income tax at AW100 is federal + state/local). Each work country uses its own rate. `afterGradBudget`'s Europe side = average over the European countries picked on the Countries tab, else all of them (`euBasisCodes`); where you study never changes it. No flat 20%/22% rates any more (removed v1.31.0, with the unused buildTransitionCarousel/buildTransitionTable). **Transition tab (v1.33.0):** where you study decides ONLY the monthly loan payment (`calculateCostData(...).monthlyPayment`, funding from `insightFunding()` so all tabs agree); where you work decides pay, tax and living cost (`workBudget`). One grid per career: rows = study countries (`S.costCC`, else `S.cc`), columns = work countries (pills for every country with living data, stored in `S.transitionWork`; default from `S.vision` and the Countries tab, never empty). Each cell = money left a month, coloured red below 0, amber under 10% of take-home, green otherwise; clicking a cell shows its full breakdown below (selection per career, kept in the `transitionSel` variable, not persisted). Desktop = table; mobile portrait = one card per career (hand-built `.carousel-wrap`, not `buildCarouselHTML`, which clips a single card). The Europe average only exists in `afterGradBudget` for the Insights tab
      - Keep `tuition`, `tuitionNote`, `faqs`, `free`/`need` text consistent with the numbers (last checked 2026-12)
      - Changing subject: `changePolicy` starts with Easy / Moderate / Difficult / Very difficult (Insights chapter 3 uses it with how varied the careers are and the flexibility motivation); `changeMajorNote` says how switching works there (application system, year-one rules). Entry-requirement insights for health, engineering/science/computing and Law are generated in `buildInsightChapters` for every chosen country except the US and Canada (direct entry from school), once for all those countries
      - Language of teaching (Dec 2026, bachelor's level): `language` = short display text; `englishBachelors` = all | many | some | few | very few; `localLanguages` = names matching the `languages` selector options (plus Norwegian); `localLanguageLevel` = usual CEFR level for local-language programs ('' if English); `languageNote` = one plain fact or null. The Insights language check (chapter 3, × languages spoken and learning speed) and `getLanguageInsight()` use these fields only (a country counts as English-friendly when `englishBachelors` is all or many). Don't match words in `language` text: before v1.28.8 that called Germany and Denmark English-friendly and invented program counts. Many master's are in English where bachelor's aren't, so don't mix the two
    - `universities.json` — 2,120 universities (1,314 US, 737 European, 69 Canadian) with dual tuition rates (international + EU)
      - US list (Dec 2026) = the original 474 schools plus every public/nonprofit 4-year school in IPEDS with ≥1,000 degree-seeking undergrads and ≥50 bachelor's degrees a year, excluding associate-dominant colleges (Carnegie 2021 basic 1–14) and seminaries. Same-named schools get ` (ST)` appended
      - US `programs` come from IPEDS 2023 completions (`completions-cip-6/2023/?sex=99&race=99&majornum=1&award_level=7` for bachelor's, `award_level=23` for professional doctorates): a program is listed if the school awarded ≥1 bachelor's in its CIP codes. Medicine, Dentistry, Veterinary Medicine and Law need the professional degree itself (MD/DO, DDS/DMD, DVM, JD), so they mean "has a medical/dental/vet/law school". Scripts: `university/data/ipeds/` (fetch_*.py, averages.py, build_us.py; run order in each docstring). The CIP → program table is `BACH`/`PROF` in build_us.py; keep program names matching `career-to-qs-subject.json`
      - New US schools have `qs_rank` '' and `strengths` []. Schools without an IPEDS admit rate (open admission) have `acceptance_rate` '' and an `admission_note`
      - The universities tab shows at most `UNI_DISPLAY_LIMIT` (100) schools per country, most selective first, with a note giving the full count
      - European list (Dec 2026) = the original 83 schools plus every public institution in EHESO (the EU's Higher Education Sector Observatory, formerly ETER; 2023 data, CC BY 4.0) with ≥1,000 bachelor's/long-degree students, plus listed medical and vet schools. Private institutions (EHESO legal status 1) are left out because their fees aren't known, except the 12 in build_eu.py's `PRIVATE` allowlist (Bocconi, Cattolica, Humanitas, San Raffaele, IE, Ramon Llull/ESADE, Navarra, CEU San Pablo, CEU Cardenal Herrera, Alfonso X, Catholic Univ. of Valencia, European Univ. of Madrid): `type` 'Private', fees from each school's own site (source URL and date in a comment per school, converted at 1.15 USD/EUR, rounded to $100), one typical degree per school, and the note says fees vary. Not included: University of Buckingham (its fee page gives only a "from" price for Medicine, not a typical degree). To add a private school, add it to `PRIVATE` with a verified fee and rerun build_eu.py --apply (it won't duplicate), then `build_leiden.py --apply` Scripts: `university/data/eter/` (fetch_eter.py, then build_eu.py [--apply], from a scratch folder; the rules are in build_eu.py's docstring)
      - European `programs` are estimates: EHESO only counts students per broad field of study (ISCED-F, e.g. "natural sciences"), so build_eu.py infers programs from field sizes, with named lists for medicine/vet/law where the data can't tell. Dentistry and Pharmacy aren't inferred. The universities tab says so under each European country (`uniLimitNote(total, country)`). For a matched school EHESO-based programs replace the old ones (those overclaimed, e.g. medicine at the Technical University of Denmark)
      - New European schools have `selectivity` '' (shown as — for US, "Grades-based" elsewhere) and `qs_rank` ''. `admissionSortKey(u)` puts schools without an admit rate after those with one, ordered by selectivity tier, `research_rank` (QS rank only if there is none), then size
      - European `student_pop` = EHESO total students (ISCED 5–7) where the school matched; 3 small arts schools (Academy of Dramatic Arts in Rome, RADA, École d'Architecture Paris-La Villette) and 2 old umbrella names (University of Toulouse, Université de Lyon) didn't and keep their old figures. Herman Brood Academy (a vocational school) and École de Chaillot (heritage training for qualified architects, wrongly listed as performing arts) were removed in Dec 2026: don't add them back
      - Canadian list (Dec 2026) = every university-type institution with ≥1,000 undergraduate-program students in Statistics Canada table 37-10-0277 (enrolments by institution and field of study, 2024/25, Open Licence). Scripts: `university/data/statcan/` (filter_statcan.py cuts the 25 GB CSV to totals in about a minute; build_ca.py [--apply] replaces all `ca` records)
      - Canadian `programs` use the US CIP table (`BACH`/`PROF` in build_us.py, read via ast) on 4-digit CIP codes: listed when 10+ students are enrolled in undergraduate or post-bachelor's programs (Canadian MDs count as post-bachelor's), 50+ for Medicine, Dentistry, Vet and Law. Enrolment, not completions, so a brand-new program can show
      - Canadian records: `city` from Wikidata plus `CITY_FIX`, `province` (shown as "City, Province"), `tuition` 29100 = national international average (countries.json, CAD 41,746 at the ECB rate), `student_pop` = all students, `language` French for francophone names. Names that clash with a US school get " (Canada)"
      - European schools have no `acceptance_rate` (most admit on grades, with no published rate); `admission_note` says how admission works. Display and sort via `formatAdmission(u)` / `admissionSortKey(u)` in helpers.js, never `u.acceptance_rate` directly
      - European `tuition` / `tuition_eu` = 2025-26 national fee levels per country (see countries.json), plus per-school overrides where fees differ (TUM, Heidelberg, Carlos III, UAM, HEC, INSEAD, Swiss schools). New schools take their country's usual public fee
      - US `student_pop` = IPEDS fall 2023 degree-seeking undergrad enrollment (Urban Institute Education Data API, no key: `educationdata.urban.org/api/v1/college-university/ipeds/fall-enrollment/2023/undergraduate/race/sex/?race=99&sex=99&ftpt=99&degree_seeking=1&class_level=99`)
      - US `tuition` = out-of-state tuition+fees; `tuition_instate` / `tuition_outofstate` hold both. Source: IPEDS 2023-24 published tuition+fees (`academic-year-tuition/2023/?level_of_study=1`, field `tuition_fees_published`; `tuition_fees_ft` can be far lower than the sticker price, so don't use it)
      - US `acceptance_rate` = IPEDS fall 2024 admitted ÷ applied (`admissions-enrollment/2024/?sex=99`), string with one decimal
      - `selectivity` follows the rate: below 15.5% Very selective, below 40.5% Selective, else Less selective. Recompute it whenever rates change
      - The selectivity filter (pills on the Universities tab) only applies to US schools; other countries' schools always show. Non-US schools without a `selectivity` show "Grades-based" instead of a badge
      - `universities.json` is written one record per line, compact (`'[\n' + ',\n'.join(json.dumps(r, ensure_ascii=True, separators=(',', ':')) ...) + '\n]\n'`), by all three build scripts, so a file diff is per school. Don't pretty-print it
      - One record per school: don't add a hand-typed short-name copy ("MIT", "Harvard") of a school already present
      - `research_rank` (string, '' if none) = rank worldwide in the CWTS Leiden Ranking Open Edition 2026 (https://open.leidenranking.com/, CWTS, Leiden University; based on OpenAlex), by number of top-10% most-cited publications (P_top_10), all sciences, 2021–2024, core publications, fractional counting (the site's defaults). Zenodo lists the data as CC0 1.0 (public domain, doi 10.5281/zenodo.23598718); we credit CWTS anyway in the list note. Shown as "Research rank: #N worldwide" via `formatResearchRank(u)`; explained under each country list in `uniLimitNote()` ("how often research is cited, not teaching"). 709 of 2,122 schools have one. `qs_rank` is no longer shown anywhere and gets no new values
      - Leiden script: `university/data/leiden/build_leiden.py` (`--extract Results.xlsx` once, ~2 min, writes the small `leiden_2026_ptop10.json` kept in the repo; then run, or `--apply`). Matches by name within the same country plus the `ALIAS` dict (our name → exact Leiden name; it prints aliases that don't resolve and the biggest unmatched Leiden schools). Leiden counts whole universities, so campuses map to the main campus only (e.g. Michigan-Ann Arbor, Ohio State Main). **Rerun it with `--apply` after build_us/build_eu/build_ca** (build_ca rebuilds all `ca` records, so they lose the field until then). Update yearly: new edition → new Zenodo Results file → `--extract`
      - Program names must match `career-to-qs-subject.json` exactly, en dash included (`Engineering – Electrical & Electronic`). Check new data for mojibake (`â€“`, `Ã©`); fix with `s.encode('cp1252').decode('utf-8')`
    - `insights.json` — Career/country/cost/language/citizenship insights
    - `career-to-qs-subject.json` — Maps career names to QS rankings subjects
    - `selectivity-display.json` — University selectivity tier display names
    - `tuition-averages.json` — US tuition averages from IPEDS 2023-24 published tuition+fees, weighted by enrollment: `instate` (public 4-year, by state), `outofstate` and `private` (national), `community` (public community college in-district, by state) and `community_national`
      - Every cost calculation (Costs, Transition, Insights, Deep Dive path) gets tuition from `getCostTuition(k)` in renderers.js: US = `getUSBaseTuition()` (these averages, following the public/private and in-state choices); other countries = `getCountryCostTuition()`. Don't read `countries.json` US `tui` directly in calculations: it's the national figure for the Countries tab comparison only
      - Funding sliders: Scholarship/Aid and College savings are **totals for the whole degree** (spread evenly over each country's degree length in `calculateCostData`, the one cost engine); Part-time work and Family support are **per year**. Before v1.29.3 the scholarship was subtracted from every year's tuition
      - Costs tab: "Amount to borrow" = total cost after support (per country, its own degree length); the green "(−$X from your support)" = `grossCost − totalCost` from `calculateCostData`, so caps (e.g. a scholarship bigger than tuition) are reflected. No bar or colour on that row. Loan rows say "No loan needed" at $0 and "Small gap …" under $5,000 (`SMALL_GAP` in renderCostTable) instead of tiny payments
      - `getCommunityCollegeRoute(fourYearTuition)` (helpers.js) = tuition saved by 2 years at community college then 2 at the 4-year rate; shown as the "Community college start" cost row and a US cost insight
    - `header-images.json` — Image URLs for header carousel
    - `selector-options.json` — Discovery selector pill options
  - **Bootcamp pathfinder:**
    - `bootcamps.json` — Bootcamp data
    - `header-images.json`, `selector-options.json`

### Data Loading & Access Patterns
- **Shared data** (`state-names.json`): Loaded at root level via framework
- **Pathfinder data**: Each pathfinder loads its own data files listed in `config.dataSources`
- **Access pattern**: Always use helper functions, never direct property access
- **Async safety**: Framework ensures data loads before rendering; no race conditions
- Carousel helpers:
  - `buildCarouselHTML()` — Creates carousel container and cards
  - `initCarousel(carouselId)` — Initializes drag/touch/snap behavior for a carousel
  - Never forget to call `initCarousel()` after dynamically rendering carousels
- University helpers:
  - `getUniversity(name)` — Query single university by name
  - `getUniversitiesByCountry(countryCode)` — Filter universities by country code
  - `getUniversitiesByProgram(program)` — Filter universities offering a specific program
  - `getUniversitiesBySelectivity(level)` — Filter by selectivity tier
  - `validateUniversitySchema(uni)` — Validate single university object
  - `validateAllUniversities()` — Validate entire dataset on load
  - `debugUniversity(name)` and `debugAllUniversities()` — Console output for testing
- Insight helpers:
  - University: `add(...)` inside `buildInsightChapters()` (see section 6); `workBudget()` (one study/work pair) and `afterGradBudget()` (US vs the average of European countries, for Insights) for after-graduation money; `andList()`, `usd()`, `loanPayment()` for text
  - Other pathfinders: `formatInsightItem()` and `renderInsightsTable()` from framework.js
- Career demand helpers (merged from DEMAND_MAP):
  - `getDemandForCareer(name)` — Get BLS demand data for a specific career; returns {label, pct, period, src} or null
  - `getDemandForCat(key)` — Derive category-level demand by averaging subcareers' percentages
  - `demandCell(d)` — Format demand data for display; returns "—" if null

## 8. Citizenship-Aware Data: Dual Rates Pattern

**When data varies by user selection, implement dual values in the data schema:**

Example: University tuition varies for EU vs international students.

**Data Schema:**
```json
{
  "name": "Cambridge",
  "tuition": 38000,              // International rate (primary/default)
  "tuition_eu": 24000,           // EU citizen rate
  "tuition_eu_note": "(post-Brexit: same as intl)"  // Transparency note
}
```

**Display Logic:**
```javascript
if(isEU && uni.tuition_eu !== undefined) {
  show tuition_eu + tuition_eu_note
} else {
  show tuition (international default)
}
```

**Key Principles:**
- Primary field (`tuition`) = international/default rate (always populated)
- Secondary field (`tuition_eu`) = EU citizen rate (only if different)
- Always include `*_note` field to explain the rate and its limitations
- If data is incomplete/estimated, document it in the note: "(est. EU rate)", "(income-based)"
- Display note transparently in UI so users know the data quality

**When to use this pattern:**
- Program costs vary by citizenship/residency (tuition, scholarships, work authorization)
- Living costs vary by visa status
- School availability changes by student nationality

**Avoid:**
- Hidden rate calculations based on citizenship (confusing)
- Silently showing different numbers without explaining why
- Hard-coding per-school rates (use data fields instead)

## 9. Career Database Normalized Schema

**All 66 careers use a normalized, queryable schema with discrete fields for salary, cost, education, growth, licensing, and portability.**

### Field Reference

#### Salary Fields (numeric, USD)
```json
{
  "salaryUS_min": 85000,      // minimum US salary, numeric USD
  "salaryUS_max": 140000,     // maximum US salary, numeric USD
  "salaryEU_min": 52000,      // minimum EU salary, numeric USD (not EUR!)
  "salaryEU_max": 85000,      // maximum EU salary, numeric USD
  "salaryNote": null          // optional: "Variable, tied to business success" for non-standard cases
}
```
- All values stored as numeric USD (even EU salaries use USD for consistency)
- Display via `formatMoneyRange(min, max)` → `"$85k–$140k"`
- The Transition tab and the Insights money checks (`workBudget`, `afterGradBudget`) use the midpoint of this range: US figures when you work in the US, EU figures for every other work country (no Canada figures exist, so Canada uses the EU estimate). Don't add a separate earnings table
- For missing US data (e.g., European Law), use EU data as fallback
- **Directional estimates, not lookups.** The site shows a disclaimer that all figures are estimates to validate.
  - The original 31 careers' EU salaries (in the first commit, source unrecorded) run ~0.3–0.8× US, median 0.58
  - The 34 careers added 2026-06-01 had AI-generated EU figures at ~0.9× US; on 2026-12-11 they were rescaled to US × the original careers' median EU/US ratio for the same category: tech 0.52, business 0.58, science 0.65, creative 0.64, health 0.47; education and agriculture 0.58 (overall median)
  - For a new career, use the same rule unless you have real EU data (e.g. Eurostat earnings by occupation)

#### Cost Fields (numeric, USD, tuition-only)
```json
{
  "costUS_min": 48000,        // total tuition for the whole degree path, low end
  "costUS_max": 180000,       // total tuition for the whole degree path, high end
  "costEU_min": 2000,
  "costEU_max": 52000
}
```
- All values represent tuition-only (no living expenses), whole degree path (e.g. Bachelor + MD), numeric USD
- **Computed, not hand-entered** — from `education.degrees` × annual tuition per degree type (Dec 2026):
  - Low = required degrees at US public in-state rates; high = required + typical degrees at private rates
  - Annual US tuition low/high: Bachelor 11,950/45,000 (College Board 2025-26); MD/DO 37,427/68,176 (AAMC 2025-26); PharmD 25,571/47,964 (AACP 2025-26); estimates: DVM 36k/70k, DDS 45k/90k, JD 30k/60k, OD 30k/54k, DPT 25k/50k, Master 13k/30k, PsyD 0/40k; PhD and Residency 0 (funded/paid)
  - EU: $650/yr (EU citizen, Germany-type fees) to $16,400/yr (non-EU, Netherlands-type fee), both at the ECB rate (v1.28.3). MD 6 / DDS 5 / PharmD 5 / DVM 6 `eu_years` are direct entry, so no bachelor is counted in the EU path
  - If a career's degrees change, recompute its costs with the same rule
- Display via `formatMoneyRange(min, max)` → `"$48k–$180k"`
- Use min/max to show range; average for category summaries
- Careers table rows say "Total tuition, whole path". Funded PhDs and paid residencies add years, not tuition, so careers that differ only by a PhD show the same tuition; the "Years of study" rows (`getCareerStudyYears(name, 'us'|'eu')` + `formatStudyYears`, helpers.js) show the difference. Required degrees are summed; typical ones show as "+N with the usual X"; in Europe MD/DDS/PharmD/DVM/JD skip the bachelor's (direct entry)

#### Education Field (structured, prerequisite-aware)
```json
{
  "education": {
    "degrees": [
      {
        "level": "undergraduate",         // undergraduate | graduate | professional | doctoral | postdegree
        "names": ["Bachelor"],            // array of degree names
        "us_years": 4,                    // duration in US (number or "3-7" for range)
        "eu_years": 3,                    // duration in EU
        "norm": "required",               // required | typical | optional
        "prerequisite": null              // prerequisite degree name, or null for first degree
      },
      {
        "level": "professional",
        "names": ["MD", "DO"],
        "us_years": 4,
        "eu_years": 4,
        "norm": "required",
        "prerequisite": "Bachelor"
      }
    ],
    "requirement_summary": "Bachelor and Professional required"  // for compact display
  }
}
```
- **Always includes Bachelor as the first degree** (foundational requirement)
- Prerequisites form a chain: Bachelor → Professional → Residency
- Display via `formatEducationSummary(eduObj)` → `"Bachelor, MD and Residency required"`
- Use `requirement_summary` for quick category-level display

#### Growth Field (structured, percentage-based)
```json
{
  "growth": {
    "direction": "positive",      // positive | negative | neutral
    "magnitude": "very_high",     // declining | flat | low | moderate | high | very_high
    "pct": 15                     // numeric percentage (BLS/authoritative source)
  }
}
```
- Magnitude derives from pct: Declining ≤ -1%, Flat < 1%, Low 1–4%, Moderate 4–8%, High 8–15%, Very high 15%+ (same rule as `magnitude()` in `data/bls/refresh_bls.py`)
- Display via `formatGrowth(growthObj)` → `"Very high (+15%)"`
- No period information stored per career; the period shown (`'2025-35'`) is set in `getDemandForCat()` in renderers.js — update it when you refresh projections

#### BLS Refresh (`data/bls/refresh_bls.py`)
- Updates `salaryUS_*`, `salaryEU_*`, `growth` and `demand` for every career in its `SOC` mapping (63 of 66; European Law, International Relations and Public Policy have no US occupation and are hand-kept)
- US salary = mean BLS OEWS national 25th–75th percentile annual wage of the mapped SOC codes (public API, no key), rounded to $1k. Last run: May 2025 OEWS data
- EU salary = new US value × that career's previous EU/US ratio, so the EU estimate tracks the US one
- Growth/demand = BLS 2025–35 employment projections from `data/bls/projections-2025-35.tsv` (copied from the BLS projections table; the XLSX link refuses scripts, so read the table in a browser)
- Pay is not refreshed where BLS has no annual wage (actors, musicians) or where it misleads (Medicine: OEWS top-codes physician pay) — see `KEEP_SALARY`
- SOC check (Dec 2026): Physics 19-2012, Astronomy 19-2011, Economics 19-3011 are already the right codes; OEWS May 2025 25th–75th: physicists $111,720–$222,760, astronomers $99,920–$166,000, economists $89,330–$174,720 (matches careers.json). Education follows BLS OOH "typical entry-level education": physicists and astronomers = doctoral (Physics and Astronomy PhD `required`; federal jobs can take a bachelor's), economists = master's (Economics Master `typical`, PhD optional; costs recomputed per the Cost Fields rule)
- Run yearly: refresh the TSV, run `python university/data/bls/refresh_bls.py`, review the before/after, bump version

#### Licensing Field (structured, scope-aware)
```json
{
  "licensing": {
    "status": "required",         // required | optional | not_available
    "type": ["PE", "CFA"],        // optional array of license abbreviations
    "scope": "state",             // global | us | state | country_specific | varies
    "qualifier": null             // optional: e.g., "varies by specialty", "for clinical roles"
  }
}
```
- Status must be one of the three standard values
- Type array lists all relevant certifications
- Scope describes geographic applicability
- Display via `formatLicensing(licObj)` → `"Required (PE, state-level)"`

#### Portability Field (structured, global context)
```json
{
  "portability": {
    "level": "HIGH",              // HIGH | MEDIUM | LOW
    "qualifier": null             // optional: e.g., "CFA globally recognized", "US bar only"
  }
}
```
- Level is always uppercase
- Qualifier provides context for international mobility
- Display via `formatPortability(portObj)` → `"High (CFA globally recognized)"`

#### Demand Field (consistent, authoritative)
```json
{
  "demand": {
    "label": "Very high",         // qualitative descriptor
    "pct": 15.8,                  // numeric percentage from BLS or authoritative source
    "src": "https://www.bls.gov/ooh/computer-and-information-technology/software-developers.htm"  // source URL
  }
}
```
- Label should match growth magnitude terminology for consistency
- Pct is numeric percentage from authoritative source (BLS preferred)
- Src provides traceability and allows users to verify data
- Display via `demandCell(demand)` → `"+15%"`

### Helper Functions

#### Query Helpers (retrieve normalized data)
```javascript
getCareerSalaryUS(name)         // → {min, max} numeric object
getCareerCostUS(name)           // → {min, max} numeric object
getCareerEducation(name)        // → {degrees[], requirement_summary}
getCareerGrowth(name)           // → {direction, magnitude, pct}
getCareerLicensing(name)        // → {status, type, scope, qualifier}
getCareerPortability(name)      // → {level, qualifier}
getDemandForCareer(name)        // → {label, pct, src}
getSub(name)                    // → full career object
getCategorySubjects(catKey)     // → {careerName: careerObj, ...}
```

#### Display Formatters (convert to readable strings)
```javascript
formatMoneyRange(min, max)      // "$85k–$140k" (used for salary and cost)
formatEducationSummary(eduObj)  // "Bachelor, MD and Residency required" (serial comma format)
formatGrowth(growthObj)         // "Very high (+15%)" (magnitude with percentage)
formatPortability(portObj)      // "High" or "High (CFA globally recognized)"
formatLicensing(licObj)         // "Required (PE, state-level)"
```

#### Validation & Debug Helpers
```javascript
validateAllCareers()            // → {total: 66, valid: X, invalid: Y, errors: [...]}
debugCareer(name)               // → console output of all career fields
```

### Category-Level Aggregation

Use `aggregateCategoryData(catKey, fieldName)` to compute category summaries:

```javascript
aggregateCategoryData('tech', 'education')    // → {display: "Bachelor and Professional typical"}
aggregateCategoryData('tech', 'salaryUS_min') // → {display: "$85k Average"}
aggregateCategoryData('tech', 'growth')       // → {display: "Very high (+15%)"}
```

**Logic:**
- **Education:** Analyzes degree patterns across all careers in category, returns intelligent summary ("Bachelor and Professional typical")
- **Salary/Cost:** Averages min/max values, formats as single average figure
- **Growth:** Finds most common magnitude, averages percentages
- **Portability/Licensing:** Finds most common status

### Adding a New Career

**Step 1: Gather Data**
- Salary (US & EU): numeric min/max from BLS or O*NET
- Cost (US & EU): tuition-only 4-year estimates
- Education: degrees with levels, prerequisites, and durations
- Growth: direction, magnitude, percentage from BLS Labor Outlook
- Licensing: status, types, scope, and qualifiers
- Portability: level and context qualifiers
- Demand: label, percentage, and authoritative source

**Step 2: Create Career Object**
```json
{
  "growth": {"direction": "positive", "magnitude": "high", "pct": 11},
  "education": {
    "degrees": [
      {"level": "undergraduate", "names": ["Bachelor"], "us_years": 4, "eu_years": 3, "norm": "required"}
    ],
    "requirement_summary": "Bachelor required"
  },
  "portability": {"level": "HIGH", "qualifier": null},
  "licensing": {"status": "optional", "type": ["CPA"], "scope": "us", "qualifier": null},
  "resources": [{"title": "AICPA", "url": "https://www.aicpa.org/"}],
  "postGraduateFunded": false,
  "typicalPostGraduateYears": 0,
  "demand": {"label": "Moderate", "pct": 6, "src": "https://www.bls.gov/ooh/..."},
  "salaryUS_min": 70000,
  "salaryUS_max": 120000,
  "salaryEU_min": 35000,
  "salaryEU_max": 64000,
  "costUS_min": 180000,
  "costUS_max": 180000,
  "costEU_min": 12000,
  "costEU_max": 12000
}
```

**Step 3: Add to careers.json**
1. Find the appropriate category (or create new one)
2. Add career object to category.subjects with career name as key
3. Validate JSON (no syntax errors)
4. Test in browser to verify display

**Step 4: Update Insights (if needed)**
- Check if career needs custom insights in `renderInsights()` function
- Add any career-specific conditions (motivation matching, country-specific notes, etc.)

---

## 10. Framework Architecture & Reusability

**Completed as of v1.20.0:** Framework consolidation achieved—all pathfinders now use shared framework code.

✅ **Shared Framework (framework.js):**
- CSS (all styling for all pathfinders)
- Data loaders (async coordination, validation)
- State management (localStorage, `saveState()`, `loadState()`)
- UI builders (`buildHeader()`, `buildSelectors()`, etc.)
- Event dispatchers (`go()`, carousel interactions, pill toggles)

✅ **Pathfinder-Specific Code:**
- `config.js` — Pathfinder configuration (no code duplication)
- `helpers.js` — Domain-specific query/format helpers (unique per pathfinder)
- `renderers.js` — Custom rendering logic (optional, only if needed)

**File Structure Benefits:**
- **Bootcamp** (minimal): 1.5KB index + small data files (validates framework is truly generic)
- **University** (full): 40KB index + large data files (complex, real-world example)
- Both reuse 100% of framework code and CSS

**Key Principle:** Never duplicate code. Framework handles all boilerplate; pathfinders only define configuration and domain logic.

## Generic Discovery Selectors Pattern

**Discovery selectors are built dynamically from config.js, not hardcoded HTML.**

**Implementation (framework.js):**
1. `buildSelectors(config, containerId)` — Generates selector HTML from config array
2. `renderDiscoverySelectorOptions(selectors)` — Populates pill options from `SELECTOR_OPTIONS` (loaded from data)
3. `renderDiscoveryPills()` — Applies saved state "on" class to pills
4. State management: Pills call `saveState()` on click; `loadState()` restores them on page load

**Config format (in pathfinder/config.js):**
```javascript
selectors: [
  { id: 'motivations', label: 'Select One or More', title: 'What are your motivations?', description: '...' },
  { id: 'cost', label: 'Select one', title: 'How important is cost?', description: '...' },
  // ... define all discovery questions
]
```

**Data format (in pathfinder/data/selector-options.json):**
```json
{
  "motivations": ["Career growth", "Work-life balance", "Salary"],
  "cost": ["Very important", "Important", "Not important"]
}
```

**To customize selectors:** Edit `config.js` and `data/selector-options.json`. Framework handles rendering and state automatically.

---

## Generic Header Component Pattern

**Header is built dynamically from config + data files, not hardcoded HTML.**

**Implementation (framework.js):**
1. `buildHeader(config)` — Takes config object and:
   - Loads header images from JSON file
   - Builds header HTML with carousel
   - Initializes image rotation (2.2s transitions)
   - Sets up music toggle and playlist selectors

2. `initHeaderCarousel()` — Handles image transitions and carousel behavior

**Config format (in pathfinder/config.js):**
```javascript
header: {
  title: 'University Pathfinder',
  subtitle: 'Explore careers, compare countries...',
  imagesFile: 'header-images.json',
  enableMusic: true
}
```

**Data format (in pathfinder/data/header-images.json):**
```json
{
  "images": [
    "https://images.unsplash.com/...",
    "https://images.unsplash.com/...",
    // ... image URLs
  ]
}
```

**Template (in pathfinder/index.html):**
```html
<div id="header-container"></div>
<!-- Framework injects header HTML here -->
```

**To customize header:** Edit `config.js` header section and `data/header-images.json`. Framework handles carousel, music, and rendering.

---

## Framework Async Coordination Pattern

**When using Promise.all() to coordinate loaders + state restoration:**

1. **Never call saveState() during loader execution** — Loaders run before loadState() completes. Any saveState() call in a loader overwrites localStorage, erasing previously saved user state. Example culprit: validation code that calls saveState() after filtering invalid entries.

2. **Render first, then restore state** — In Promise.all().then() block:
   ```javascript
   Promise.all([...loaders...]).then(() => {
     renderPathfinderTab('discover');  // Creates DOM elements first
     loadState();                       // Then applies saved state to them
   });
   ```
   Pills must exist before loadState() tries to apply "on" class.
   
3. **Range sliders and empty values** — never set a range input's `value` to `null`/`''`: the browser puts it at the midpoint (scholarship slider → $50,000). Before v1.28.7 `loadState()` did this for every visitor who hadn't moved the cost sliders, so costs assumed ~$150k of funding. Restore with a default (`state.x == null ? 0 : state.x`). Cost calculations read the slider elements, so the slider is the source of truth for amounts

4. **Saved names can go stale** — `S.cats` / `S.subCareers` come from localStorage and may name categories or careers that careers.json later renamed or removed. `pruneUnknownCareers()` (helpers.js) drops unknown ones; `loadState()` and the Promise.all finish call it, and it does nothing until `CAREERS_LOADED` (so never call it from a loader). `renderInsights` also skips a `getSub()` that returns null. When you rename a career, saved states heal themselves.

5. **Catch duplicate loader calls** — When refactoring async loaders into Promise.all(), check for and remove redundant calls elsewhere (e.g., lines that call `loaderFunc()` after already adding it to the promise list). Each loader should execute exactly once.

6. **Console logs confirm execution** — Single console line per loader (e.g., "✓ Loaded countries.json") means once. Duplicate lines mean loaders are running twice.

---

## 11. Side Hustle Pathfinder: Pathways & Semantic Synthesis

**Side Hustles are synthesized dynamically from Knowledge × Pathways intersection using semantic rules (no pre-authored list).**

### Data Model: Pathways (64 monetization methods)

Each pathway has normalized semantic metadata:

```javascript
{
  id: "consulting",
  name: "Consulting",
  strength: "business",  // technical | creative | business | interpersonal | passive | experiential
  roles: ["Advisor", "Strategist", "Expert"],
  adjectives: ["Strategic", "High-touch", "Premium"],
  daily_activity: "Advise clients, analyze problems, present recommendations",
  value_delivery: "Direct from clients (premium rates)",
  effort_type: "active",  // active | passive | hybrid
  requires_presence: true
}
```

**Helper functions:**
```javascript
getPathway(id)                    // → pathway object
getPathwaysByCategory(categoryName) // → array of pathways
getAllPathwayCategories()         // → array of category names
```

### Data Model: Knowledge Domains (51 skill areas)

Each domain has semantic characteristics for matching:

```javascript
{
  id: "data_analysis",
  name: "Data Analysis",
  strength: "analytical",  // technical | creative | analytical | business | interpersonal
  roles: ["Analyst", "Advisor", "Strategist"],
  adjectives: ["Insight-driven", "Data-backed"],
  daily_activity: "Measure, analyze, present findings",
  marketDemand_score: 5  // 1-5
}
```

### Side Hustle Synthesis: Knowledge × Pathways

**Rule-based combination (no AI):**

```javascript
function synthesizeSideHustle(knowledgeDomain, pathway) {
  return {
    name: generateName(knowledge, pathway),
    // Name via rules: [Role] + [Strength combo]
    // E.g., "Data Analysis" + "Consulting" → "Data Strategy Advisor"
    
    description: generateScaffold(knowledge, pathway),
    // Scaffold via string templates + semantic fields
    
    effort_type: blendEffortTypes(knowledge, pathway),
    scalability: assessScalability(knowledge, pathway)
  };
}
```

**Naming rules (deterministic):**
- If `knowledge.strength == "analytical"` AND `pathway.strength == "business"` → "Strategy Advisor"
- If `knowledge.strength == "creative"` AND `pathway.strength == "passive"` → "Content Creator"
- Fallback: "[Role] via [Pathway]"

**Scaffold display (Option 1: Structured Components):**
```
Data Strategy Advisor (Data Analysis + Consulting)

WHAT: Your analytical expertise applied through strategic advisory work
HOW YOU'D WORK: Analyze client data, present recommendations, guide decisions
WHY THIS WORKS: Analytical thinking + high-touch advisory positioning
FOR YOU IF: You love solving data puzzles + enjoy client relationships
```

No prose writing—only templated components assembled from semantic rules.

## 12. Responsive Table/Carousel Dual-Render Pattern

**Problem:** Desktop needs table rows for easy scanning; mobile needs carousel cards for touch-friendly navigation.

**Solution:** Render BOTH from same data, use CSS media queries (`min-aspect-ratio: 1/1.2`) to show/hide.

```javascript
// Build rows/columns from same data structure
const rows = [
  ['Startup Cost', (itemKey) => getItem(itemKey).cost],
  ['Monthly Income', (itemKey) => formatMoney(getItem(itemKey).income_min, getItem(itemKey).income_max)],
  // ... more rows
];

const itemNames = displayedItems.map(i => i.name);

// Render BOTH
html += buildTableHTML(rows, itemNames, (name) => name, 'table-id');
html += buildCarouselHTML(rows, itemNames, (name) => name, 'carousel-id');

// Add click handlers to BOTH
setTimeout(() => {
  // Table rows
  document.querySelectorAll('#table-id tbody tr').forEach((row, idx) => {
    row.onclick = () => handleItemClick(displayedItems[idx]);
  });
  // Carousel cards
  document.querySelectorAll('#carousel-id .carousel-card').forEach((card, idx) => {
    card.onclick = () => handleItemClick(displayedItems[idx]);
  });
  initCarousel('carousel-id');
}, 50);
```

**CSS Media Queries (in framework.js):**
- Mobile (max-aspect-ratio < 1/1.2): Carousel displays as `overflow-x:auto` scrollable flex
- Desktop (min-aspect-ratio ≥ 1/1.2): Carousel converts to `flex-wrap:wrap` grid (2 columns)

**Benefits:**
- Single data structure, two layouts
- No duplicate logic
- Automatic responsive behavior via CSS
- Users see optimal UX for their device

## 13. Unified Tab Renderer Pattern

**Problem:** Multiple tabs show similar data (table view with filters, sorting, navigation). Lots of code duplication.

**Solution:** Create a generic renderer function parameterized by title, sort function, navigation tabs.

```javascript
function renderDataTableView(
  containerId,
  title,
  subtitle,
  displayedItems,
  sortFn,      // (a, b) => number or null for no sort
  backTab,
  nextTab
) {
  // 1. Check container & data exist
  // 2. Apply sort if provided
  // 3. Build header + filter selectors
  // 4. Render table + carousel from same rows/cols
  // 5. Add click handlers to both
  // 6. Add navigation buttons with backTab/nextTab
}

// Usage (Pathways tab):
function renderPathways() {
  const categories = getAllPathwayCategories();
  // Render category selector + pathway selector + comparison table/carousel
}

// Usage (Side Hustles tab - synthesized matches):
function renderSideHustles() {
  const matches = matchSideHustles(S.selectedKnowledgeDomains, S.selectedPathways);
  // Render synthesized combinations as scaffold cards
}
```

**Benefit:** 80% less code duplication between similar tab renderers.

## 14. Insights System Pattern

**Structure (insights.json):**
```json
{
  "insights": [
    {
      "type": "pro",
      "title": "Clear title (no emoji)",
      "msg": "✅ Message text starting with emoji"
    },
    {
      "type": "con",
      "title": "Warning insight",
      "msg": "⚠️ Specific caution about a choice"
    }
  ]
}
```

**Types & Display:**
- `type: 'pro'` → ✅ green (`var(--ok)`)
- `type: 'neutral'` → ℹ️ gray (`var(--tx2)`)
- `type: 'con'` → ⚠️ orange (`var(--warn)`)
- `type: 'conflict'` → 💥 red (`var(--bad)`)

**Rendering (simple card layout):**
```javascript
function renderInsights() {
  const insights = (window.INSIGHTS && window.INSIGHTS.insights) || [];
  const typeColors = { pro: 'var(--ok)', neutral: 'var(--tx2)', con: 'var(--warn)', conflict: 'var(--bad)' };
  
  let html = '<div style="display:grid;gap:12px">';
  insights.forEach(insight => {
    html += `
      <div style="border:1px solid var(--bdr);padding:12px;border-radius:6px;background:var(--lt)">
        <div style="font-weight:600;color:${typeColors[insight.type]}">${insight.title}</div>
        <div style="font-size:13px;color:var(--tx)">${insight.msg}</div>
      </div>
    `;
  });
  html += '</div>';
  container.innerHTML = html;
}
```

**Key Rules:**
- ✅ Title has NO emoji (for semantic clarity)
- ✅ Message text STARTS with emoji (for visual scannability)
- ✅ Emoji determines color via type field
- ✅ Load from insights.json async, add to config.dataSources

## 15. Category/Hustle Filter Pattern (Multi-Tier)

**Problem:** Need to filter complex data by category AND specific items, with state sync across tabs.

**Solution:**
1. Two separate state arrays: `selectedCategories[]` and `selectedItems[]`
2. Category pills control visibility of item pills
3. State syncs across tabs via renderDiscoveryPills()-style function

```javascript
function toggleCategory(catKey, el) {
  el.classList.toggle('on');
  
  // Toggle category in state
  const idx = S.selectedCategories.indexOf(catKey);
  if (idx > -1) {
    S.selectedCategories.splice(idx, 1);
    // When deselecting category, remove items from that category
    const itemsInCat = getItemsByCategory(catKey).map(i => i.name);
    S.selectedItems = S.selectedItems.filter(i => !itemsInCat.includes(i));
  } else {
    S.selectedCategories.push(catKey);
    // Keep existing item selections when adding category
  }
  
  saveState();
  renderAllAffectedTabs();  // Render ALL tabs that show filters
  setTimeout(() => syncFilterPillsAcrossTabs(), 50);
}

function syncFilterPillsAcrossTabs() {
  // Update category pills on ALL tabs to match S.selectedCategories
  document.querySelectorAll('[data-q="category"] .pill').forEach(p => {
    const catKey = getCategoryKey(p.textContent);
    if (S.selectedCategories.includes(catKey)) {
      p.classList.add('on');
    } else {
      p.classList.remove('on');
    }
  });
  
  // Update item pills on ALL tabs
  document.querySelectorAll('[data-q="item"] .pill').forEach(p => {
    if (S.selectedItems.includes(p.textContent)) {
      p.classList.add('on');
    } else {
      p.classList.remove('on');
    }
  });
}
```

**Key Principles:**
- Deselecting category removes selected items from that category
- Selecting category keeps existing item selections
- All pill updates happen in one sync function (called after any toggle)
- Each tab renderer calls syncFilterPillsAcrossTabs() after building filter HTML

## 16. Framework Helper Function Reference

**UI Builders (in framework.js):**
- `buildTableHTML(rows, columnKeys, columnLabel, tableId)` → HTML string for desktop table
- `buildCarouselHTML(rows, columnKeys, columnLabel, carouselId)` → HTML string for mobile carousel  
- `buildSelectors(selectorsConfig, containerId)` → Builds discovery selector pills from config
- `buildHeader(config)` → Builds header with carousel images + music player

**Carousel & Interaction:**
- `initCarousel(carouselId, containerSelector)` → Enables drag/touch/snap behavior
- `go(tabId)` → Navigate between tabs (handles show/hide, calls renderPathfinderTab)
- `dispatchTogglePill(containerSelector, value, stateField, onToggle)` → Single-select pill toggle
- `dispatchMultiTogglePill(containerSelector, value, stateArray, onToggle)` → Multi-select pill toggle

**State Management:**
- `saveState()` → User-defined per pathfinder, saves to localStorage
- `loadState()` → User-defined per pathfinder, restores from localStorage
- Each pathfinder defines: `pick1(q, el)`, `pickN(q, el)` for pill clicks

**When to use buildTableHTML vs buildCarouselHTML:**
- Always use BOTH for responsive dual-render pattern
- buildTableHTML: rows as table rows, columns as table columns
- buildCarouselHTML: rows become cards, columns become card columns (flipped orientation)

**Insights Table Rendering:**
- `renderInsightsTable(title, subtitle, firstColHeader, items, carouselId)` → Shared helper for insights display
- Renders 3-column table: Item Name | Strengths (pros) | Considerations (cons)
- Items must be objects with: `{title: string, name: string, pros: [string], cons: [string]}`
- Used by both University and Side Hustle pathfinders

---

## 17. Insights Tab Pattern - Narrative + Dynamic Analysis (Side Hustle; University uses the five chapters in section 6)

**Structure (shared across University and Side Hustle):**

1. **Narrative Paragraph** — Generated from discovery selections, highlights user's constraints/goals:
   ```javascript
   function generateNarrativeParagraph(selectedItems) {
     const parts = [];
     if (S.timeCommitment) parts.push('You prefer ' + S.timeCommitment + '.');
     if (S.budget) parts.push('Budget is ' + S.budget + '.');
     if (S.goals && S.goals.length > 0) parts.push('Your goals: ' + S.goals.join(', '));
     if (selectedItems && selectedItems.length > 0) parts.push('Selected: ' + selectedItems.join(', '));
     return '<p>' + parts.join(' ') + '</p>';
   }
   ```

2. **Dynamic Insights with Pros/Cons** — Compare each item against user selections:
   ```javascript
   function generateInsightsWithProsCons(items) {
     return items.map(item => {
       const pros = [];
       const cons = [];
       
       // Analyze alignment with each user selection
       if (S.timeCommitment && itemRequiresTime(item) > availableTime(S.timeCommitment)) {
         cons.push('⚠️ Time requirement exceeds your availability');
       } else {
         pros.push('✅ Time commitment aligns with your goal');
       }
       
       // ... continue analysis for other constraints
       
       return {
         title: item.name,
         pros: pros.length > 0 ? pros : ['—'],
         cons: cons.length > 0 ? cons : ['—']
       };
     });
   }
   ```

3. **Table Display** — Use `renderInsightsTable()` helper:
   ```javascript
   const analysis = generateInsightsWithProsCons(selectedItems);
   html += renderInsightsTable(
     'Item Analysis',              // title
     'How items fit your goals',   // subtitle
     'Item Name',                  // firstColHeader
     analysis,                     // items with pros/cons
     'insights-carousel'           // carouselId for mobile
   );
   ```

**Key Principles:**
- Narrative should be generated, not static — reflect actual user selections
- Pros/cons should compare items against discovery selections, not generic insights
- Use emoji in the text itself (✅, ⚠️, ℹ️) for visual scannability
- Empty pros/cons default to '—' rather than hiding the row
- Call renderInsightsTable once per data category; don't create custom tables for insights

**Example Flow:**
1. User selects: 10-20 hrs/week, $500 budget, wants $2K/month income
2. Narrative paragraph: "You're looking for side hustles that fit 10-20 hours/week. Your startup budget is $500. You want to earn $2K/month."
3. For each selected hustle, analyze alignment:
   - Time: 15-25 hrs/week required? Exceeds 20-hour limit → add ⚠️ con
   - Cost: $300-500 startup? Fits budget → add ✅ pro
   - Income: Can earn $2K+/month? Yes → add ✅ pro
4. Table shows: Hustle Name | [✅, ✅, ...] | [⚠️, ...]

---

- The page footer in `university/index.html` says all figures are estimates from public sources to verify; keep it when restructuring the page

**Last Updated:** 2026-12-12 (Deep Dive fact-check and plain-English pass, v1.33.2)
