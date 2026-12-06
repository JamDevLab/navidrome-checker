# Navidrome Checker

Browser extension (Chrome and Firefox, Manifest V3) that shows whether the song playing on a music site is already in the user's Navidrome library (Subsonic API). Profile: single-file-web, adapted for a browser extension (JamDevLab playbook, `~/workspace/01-opensource-playbook`), same layout as `../Mealie-Scraper/mealie-recipe-importer`.

## Commands

```bash
npm test                          # run before reporting anything as done
npm run icons                     # icons/*.png from docs/icon.svg
npm run screenshots               # docs/screenshots/{en,de}/ with demo data
npm run social                    # docs/social-preview.png (after screenshots)
```

No build step for Chrome: the folder itself is the extension; Firefox gets a patched copy (see below). The release ZIP is built in `.github/workflows/release.yml`; `firefox-xpi.yml` signs the Firefox copy of that ZIP later and attaches the XPI (`tools/amo.mjs` asks Mozilla for the status).

## Structure

- `src/core.js`: pure logic (title cleanup, matching, Subsonic URLs, token, MD5, wishlist, CSV), no browser APIs, every function tested in `test/`.
- `src/background.js`: module; calls `search3`/`ping`, sets the badge per tab, registers the content script for the user's extra sites (`scripting.registerContentScripts`, id `custom-sites`).
- `src/content.js`: classic script (content scripts cannot import), polls `navigator.mediaSession.metadata`, shows the button in a closed shadow root, answers the popup's `status` message.
- `src/options.*`: server, user, password → token, indicator switch, extra sites; requests host permissions.
- `src/i18n.js` + `_locales/{en,de}/messages.json`: all UI texts.
- `src/style.css`: the only place for colors and spacing (accent `#3f7de0`).

## Must not break

- `browser_specific_settings.gecko.id` (`navidrome-checker@jamdevlab`): Firefox updates and AMO signing depend on it.
- Storage keys in `chrome.storage.local` (`serverUrl`, `authMode`, `apiKey`, `user`, `token`, `salt`, `disabledSites`, `showIndicator`, `indicatorPosition`, `indicatorStyle`, `customSites`, `wishlist`): renaming loses users' settings.
- The password is never stored, only `token` = md5(password + salt) and `salt`; never send `p=`. With `authMode: "apiKey"` send only `apiKey` (OpenSubsonic; a `u` next to it is error 43), see `authParams`. Token stays in `storage.local`, never `storage.sync`.
- Version must match in `manifest.json` and `package.json` (a test checks it); AMO rejects a version it has already signed.
- `manifest.json` is the Chrome manifest (`background.service_worker` only; Chrome warns about `background.scripts`). `tools/build-firefox.mjs` (`npm run firefox`) writes the Firefox copy to `.tools/firefox/` with `background.scripts`; CI lints and the release signs that copy.

## Domain rules

- Matching: search `search3` with the cleaned title only, then compare title and artist client-side (`findSong`). Add a test for every new cleanup rule.
- Navidrome album page: `<base>/app/#/album/<id>/show`.
- No Navidrome logo and no real artist names in screenshots: the icon is a record player, demo data uses obvious placeholder names (no real artists or songs).

## Exceptions to the playbook

- No profile for browser extensions yet; single-file-web is the closest. Tests import `src/core.js` as an ES module.
- The UI language follows the browser language (`_locales`), there is no switch inside the extension.
- Release assets are a ZIP and a signed XPI with the version in the name.
- `tools/chrome.mjs`, `make-icons.mjs` and `make-screenshots.mjs` are project scripts next to the template `make-social.mjs`.
