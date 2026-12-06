<div align="center">

<img src="docs/icon.svg" width="96" alt="">

# Navidrome Checker

### Already in your library?

**English** · [Deutsch](README.de.md)

[![Release](https://img.shields.io/github/v/release/JamDevLab/navidrome-checker)](https://github.com/JamDevLab/navidrome-checker/releases/latest)
[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue)](LICENSE)
[![CI](https://github.com/JamDevLab/navidrome-checker/actions/workflows/ci.yml/badge.svg)](https://github.com/JamDevLab/navidrome-checker/actions/workflows/ci.yml)

</div>

A browser extension for Chrome and Firefox that shows whether the song playing on Spotify, YouTube Music, Deezer and other music sites is already in your self-hosted [Navidrome](https://www.navidrome.org) library. If you discover music while streaming, it tells you which songs are still missing from your own collection.

![Music player page with the status button and the extension popup: song found in Navidrome](docs/screenshots/en/overview.png)

## Features

- A small button on the music site and a badge on the toolbar icon show the result for the playing song: ✓ in Navidrome, ✗ missing.
- Compares both title and artist, so a cover version by another artist does not count. Case, accents, "feat.", "Remastered 2011", "(Official Video)" and similar extras are ignored.
- Album check: the popup also says whether the album is in Navidrome and with how many tracks.
- Click on ✓ opens the album in the Navidrome web interface.
- Click on ✗ puts the song on a wishlist; the popup shows the list and exports it as CSV.
- Works on YouTube Music, Spotify, Deezer, Tidal, SoundCloud, Bandcamp, Apple Music and monochrome.tf. More sites can be added in the settings.
- Works with Navidrome and should work with other Subsonic-compatible servers (only `search3` and `ping` are used).
- Texts in English or German, depending on the browser language.

## Privacy

- The extension has no ads, tracking or analytics. It sends song title, artist and album only to the Navidrome server you configure.
- The recommended login is an API key from Navidrome 0.65 or newer. You can revoke it on its own without changing your password.
- With username and password, the password itself is not stored: the settings page derives a salted token from it (Subsonic token authentication) and stores only that token.
- Key and token stay in the browser's local extension storage and are not synced.
- The extension only gets access to your Navidrome address and the extra sites you enter, and only after you allow it.

## Quick start

1. Install the extension in Firefox or Chrome (see [Installation](#installation)).
2. Enter your Navidrome address and an API key (or username and password) in the extension's settings (see [Setup](#setup)).
3. Play a song on one of the supported sites. After a moment the button at the bottom right shows ✅ or ❌. Tabs that were already open before the installation need a reload once.

## Installation

Download the newest version from the [releases page](https://github.com/JamDevLab/navidrome-checker/releases/latest): `navidrome-checker-X.Y.Z.xpi` for Firefox, `navidrome-checker-X.Y.Z.zip` for Chrome, Edge and Brave. To check the download, put `SHA256SUMS.txt` from the same release next to it and run `sha256sum -c SHA256SUMS.txt`.

### Firefox (version 140 or newer)

1. Open `about:addons` in Firefox.
2. Click the gear icon and choose *Install Add-on From File…*, then select the `.xpi` file. Dragging the file into a Firefox window works too.
3. Confirm with *Add*. Firefox asks for access to the music sites; allow it, or the extension cannot see what is playing.
4. Optional: click the puzzle icon in the toolbar, then the gear next to *Navidrome Checker*, and choose *Pin to Toolbar*.

Mozilla signed the file, so the extension stays installed after a restart. For an update, install the new `.xpi` the same way.

### Chrome, Edge and Brave

Chrome only installs extensions from its store without asking, so this one is loaded as an "unpacked" extension:

1. Unzip the `.zip` into a folder you keep, for example `Documents/navidrome-checker`. The browser loads the extension from this folder; if you delete it, the extension is gone.
2. Open `chrome://extensions` (Edge: `edge://extensions`, Brave: `brave://extensions`).
3. Switch on *Developer mode* at the top right.
4. Click *Load unpacked* and choose the unzipped folder (the one with `manifest.json` in it).
5. Optional: click the puzzle icon in the toolbar and pin the extension.

For an update, replace the folder's contents with the new `.zip` and click the reload arrow on the extension's card in `chrome://extensions`. Your settings stay.

## Setup

1. Click the extension icon, then the gear (or in Firefox: `about:addons` → the extension → *Settings*).
2. Enter your Navidrome address as it appears in the browser's address bar, for example `https://music.example.org`.
3. Choose the login: with Navidrome 0.65 or newer, create an API key for this extension in Navidrome and paste it; with older versions, enter your username and password.
4. Click *Save*. The browser asks whether the extension may access this address; allow it, or the extension cannot reach Navidrome.
5. Click *Test connection* to check the login.

| Setting | Meaning |
|---|---|
| Navidrome address | e.g. `https://music.example.org` or `http://nas.local:4533` |
| Login | API key (Navidrome 0.65+) or username and password; of the password only a derived token is stored |
| Show the status button | off = only the badge on the toolbar icon |
| Style | dark (like Navidrome, default), light with a coloured ring, or filled in the status colour |
| Position of the status button | bottom right (default), bottom left, top right or top left, in case it covers a control of the player |
| Sites | untick a built-in site to switch the extension off there |
| Extra sites | one per line, e.g. `player.example.com`; the browser asks for access when you save |

Extra sites work if their player reports the song to the browser through the [Media Session API](https://developer.mozilla.org/docs/Web/API/Media_Session_API). Most web players do this, because it fills the media controls of the operating system.

![Settings](docs/screenshots/en/settings.png)

### Limits

- The extension compares names only. It misses a title that is written very differently, and a live version can count as found if you only have the studio version.
- The album check looks for an album with the same name and artist. It does not check whether your copy has every track of the streaming album.
- The wishlist lives in the browser's extension storage. Removing the extension deletes it, so export it as CSV from time to time.

## Development

Requirements: Node.js 20 or newer (tests and scripts only, no npm packages), Google Chrome or Chromium for the graphics.

```sh
npm test
```

Chrome: load the folder itself as an unpacked extension (*Load unpacked*), there is no build step. Firefox has no extension service workers and needs a slightly different manifest: run `npm run firefox`, then `about:debugging` → *Load Temporary Add-on* → `.tools/firefox/manifest.json`.

### Screenshots and graphics

```sh
npm run icons
npm run screenshots
npm run social
```

Icons come from `docs/icon.svg`. Screenshots use the real popup and settings page with made-up demo data and a mocked browser API, rendered in headless Chrome.

### Releasing

Bump the version in `manifest.json` and `package.json`, update both CHANGELOGs, tag `vX.Y.Z`. The release workflow runs the tests and publishes the ZIP with checksums right away. Then `firefox-xpi.yml` builds the Firefox copy of exactly that ZIP, has it signed on addons.mozilla.org (unlisted; needs the secrets `AMO_JWT_ISSUER` and `AMO_JWT_SECRET`) and attaches the XPI. Mozilla's approval can take hours; if the workflow gives up, start it again later by hand (*Actions → Firefox XPI → Run workflow*, with the tag).

### Project structure

- `src/core.js`: pure logic (title cleanup, matching, Subsonic URLs, token, MD5, wishlist, CSV), tested in `test/`
- `src/background.js`: asks Navidrome, sets the badge, registers the extra sites
- `src/content.js`: reads the playing song from the Media Session API, shows the button
- `src/popup.*`, `src/options.*`: popup and settings page
- `_locales/`: English and German texts
- `tools/`: icon, screenshot and social preview scripts

## Contributing

Issues and pull requests are welcome, see [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md). Please report security issues privately as described in [SECURITY.md](SECURITY.md).

## AI assistance

This project was developed with the help of AI tools (Claude by Anthropic). The maintainer set the requirements, made the design decisions and reviewed and tested the results. The code is covered by automated tests (`npm test`) but has not been independently audited. Review it yourself, or have it reviewed, before using it with your Navidrome API key or password. Please report bugs as an issue and security vulnerabilities privately (see [SECURITY.md](SECURITY.md)).

## License

Navidrome Checker is licensed under the [GNU Affero General Public License v3.0](LICENSE) or later (AGPL-3.0-or-later). Copyright (C) 2026 JamDevLab.

### Trademarks

Navidrome is an independent open-source project. Spotify, YouTube Music, Deezer, Tidal, SoundCloud, Bandcamp and Apple Music are trademarks of their respective owners. This project is not affiliated with or endorsed by any of them.
