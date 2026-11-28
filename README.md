# Running the Application

The Pokémon showcase supports `?pokemon=ivysaur&tab=description` links. The `tab` parameter accepts
`battle` or `description`; Battle is the default when it is missing or unrecognized.
Selecting a different Pokémon adds a browser history entry; switching tabs updates the current entry.
Previous and Next follow the dropdown's order, including selectable forms.
Catch Rate shows the raw value and approximate capture percentage at full HP with a standard
Poké Ball and no status condition (`capture_rate / (3 * 255) * 100`, rounded to one decimal).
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
- `Promote main -> production` (`.github/workflows/promote-to-production.yml`): weekly and manually triggered workflow that re-runs lint/build and then pushes `main` directly to `production`.
	- Includes Playwright E2E checks against the `main` URL.
	- Runs every Friday at 4:17 PM `America/Denver`.


## Authors

[Michael Lavin](https://www.linkedin.com/in/michael-lavin-2373b7198/)
