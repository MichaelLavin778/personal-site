# Running the Application

Hover or focus **Showcase** in the header to browse Pokémon and RuneLite plugin links; on small
screens, expand Showcase sections in the navigation drawer. The Showcase link still opens the Pokémon page.

**Abilities**, **Items**, and **Moves** each have a searchable catalog. Choose an entry or use
Previous and Next to browse in PokéAPI order. Each entry shows its English description and links
to Pokémon that have the ability, hold the item in the wild, or learn the move. Items also show
their sprite, category, and Fling power when available; moves show their type, damage class, power,
accuracy, PP and priority.
Selections can be bookmarked and revisited with the browser's Back and Forward buttons:

- `/showcase/abilities?ability=overgrow`
- `/showcase/items?item=oran-berry`
- `/showcase/moves?move=double-edge`

Ability, held item and move dialogs include a full-page link for the selected entry.
Browser Back returns to the Pokémon and dialog you came from.

The Pokémon showcase supports `?pokemon=ivysaur&tab=description` links. The `tab` parameter accepts
`battle` or `description`; Battle is the default when it is missing or unrecognized.
Selecting a different Pokémon adds a browser history entry; switching tabs updates the current entry.
Previous and Next follow the dropdown's order, including selectable forms.
Catch Rate shows the raw value and approximate capture percentage at full HP with a standard
Poké Ball and no status condition (`capture_rate / (3 * 255) * 100`, rounded to one decimal).
The value is colored from red (hardest) through yellow to green (easiest) using the raw catch rate,
with shades adjusted for light and dark themes.
Select **Catch Rate** on the Description tab to compare balls from 100% down to 1% HP.
The calculator title shows the selected form's front sprite beside its name when available.
Each line matches its checked box: Poké Ball is red, Great Ball is blue, and Ultra Ball is golden yellow.
When selected balls have identical catch curves, their colors alternate in dashes along the shared line.
The chart axes and grid remain visible when all balls are unchecked. The catch-chance axis
fits the highest checked curve and updates with every setting; it shows 0–100% when no checked curve rises above 0%.
The calculator starts with a Poké Ball, no status, turn 1 and wild level 50 (the showcase
has no encounter level). Base Speed, weight and typing come from the selected form.
Quick and Timer Balls respond to the turn, Nest to level, Fast to base Speed, Heavy to
weight in kg, and Net to Water or Bug typing. Status options use colored BRN, PAR, FRZ,
PSN and SLP icon badges, with None available to clear the condition. The chart extends the page's estimate
using [Ultra Sun/Ultra Moon ball and status bonuses](https://www.dragonflycave.com/mechanics/gen-vi-vii-capturing/);
it does not simulate shake checks, critical captures or special encounters.
Held items open an item dialog with English effect/flavor text and wild holder Pokémon from PokéAPI.
Item dialogs support `?pokemon=pikachu&tab=description&item=light-ball` links and navigation
between the selected Pokémon's held items; Pokémon navigation clears open dialog parameters.
The dropdown includes regional varieties (Alolan, Galarian, Hisuian, and Paldean), Mega evolutions,
and Gigantamax forms. Form selections use the variety's sprites and battle data with its species'
description data. Evolution paths show the actual source and evolved forms and exclude paths
that require a different form of the selected Pokémon or a shared ancestor. Mega and Gigantamax transformations are
shown as separate, labeled branches from the normal form, not as permanent species evolutions.
Alternative evolution methods remain separate full paths, including Mega and Gigantamax branches.

## Environment URLs

This project uses one env selector (`VITE_APP_ENV`) to choose the correct base URL.

- **local**: `http://localhost:5173/`
- **main**: `https://main.d1y82t1cx4u01s.amplifyapp.com/`
- **production**: `https://production.d1y82t1cx4u01s.amplifyapp.com/`

### Set the environment (PowerShell)

```powershell
$env:VITE_APP_ENV = "local"
npm run dev

$env:VITE_APP_ENV = "main"
npx playwright test
```

local - [localhost:5173/](localhost:5173/):
```
npm install
npm run dev
```

## Release pipeline (main -> production)

This repo uses GitHub Actions to gate direct updates into `production`.

### Workflows

- `CI` (`.github/workflows/ci.yml`): runs `npm ci`, lint, build, and Playwright against the locally served
  production build on PRs and pushes to `main`, independent of deployment timing.
- `Promote main -> production` (`.github/workflows/promote-to-production.yml`): weekly and manually triggered workflow that checks the latest `main` push CI run for the selected commit and pushes that exact commit to `production` only if CI succeeded.
	- Missing, incomplete, or unsuccessful CI blocks promotion; the workflow does not rerun tests against the deployed `main` URL.
	- Runs every Friday at 4:17 PM `America/Denver`.


## Authors

[Michael Lavin](https://www.linkedin.com/in/michael-lavin-2373b7198/)
