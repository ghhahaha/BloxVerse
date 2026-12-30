# BlockVerse (Stages 1 and 2)

A Roblox-style gaming platform that runs entirely in the browser. Static files only, so it works on GitHub Pages.

## What works in this build
- Site shell: sidebar, top bar, search, Blocks balance, notifications, loading screen, mobile bottom navigation
- Home and Discover pages with category filters, search, sorting, like/dislike, favorites, and game info pages
- Local profile (username, bio, stats), achievements with Block rewards
- Blocks currency: 500 welcome Blocks, daily reward with streaks, transaction history, no negative balances, no duplicate claims
- Settings: quality, volume, sensitivity, performance mode, theme, reset, backup export/import, delete local data
- Storage: localStorage for player data, IndexedDB for projects and published games (used by Studio in Stage 6)

## Coming in later stages
Avatar (3), Marketplace and Inventory (4), 3D engine (5), Studio (6), starter games (7), integration (8). Their sidebar entries are marked "Soon" and the Play button is disabled until the engine exists.
Everything here is local only. There is no multiplayer yet.

## Run locally
Browsers block `fetch` on `file://`, so serve the folder:
`python3 -m http.server 8000` then open http://localhost:8000

## Publish on GitHub Pages
1. Create a new public repository on github.com.
2. Upload the contents of this folder (keep `index.html` at the repository root).
3. Go to Settings > Pages. Under Build and deployment choose "Deploy from a branch", pick `main` and `/ (root)`, then Save.
4. After a minute your site appears at `https://YOUR-NAME.github.io/REPO-NAME/`.
