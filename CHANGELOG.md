# Changelog

**English** · [Deutsch](CHANGELOG.de.md)

All notable changes are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.0.1] - 2026-12-30

### Fixed

- Firefox: a server address with a port, such as `http://nas.local:4533`, could not be saved.
- A server that does not answer shows an error after 15 seconds.
- The toolbar badge no longer shows the result of the previous song when songs change quickly.
- Wishlist CSV: song titles that start with `=`, `+`, `-` or `@` are no longer read as formulas by spreadsheets.

### Changed

- The settings page uses two columns on a normal browser tab, so it fits without scrolling.
- The license is now Apache-2.0 (previously AGPL-3.0-or-later). The contributor license agreement (CLA) is dropped. Earlier releases stay under their license.

## [1.0.0] - 2026-12-06

### Added
- Shows whether the song playing on a music site is already in your Navidrome library, as a button on the page and as a badge on the toolbar icon (Chrome and Firefox).
- Matching by cleaned title and artist: ignores case, accents, "feat.", "Remastered", "Official Video" and similar extras.
- The status button can sit in any corner of the page and comes in three styles: dark (like Navidrome), light or filled (settings).
- Album check: whether the album of the playing song is in Navidrome and with how many tracks.
- Link to the album in the Navidrome web interface.
- Wishlist for missing songs, exportable as CSV.
- Supported sites: YouTube Music, Spotify, Deezer, Tidal, SoundCloud, Bandcamp, Apple Music, monochrome.tf, plus your own extra sites in the settings.
- Login with an OpenSubsonic API key (Navidrome 0.65 or newer) or with username and password (Subsonic token authentication: only a salted token is stored, never the password).
- Each built-in site can be switched off in the settings.

[Unreleased]: https://github.com/JamDevLab/navidrome-checker/compare/v1.0.1...HEAD
[1.0.1]: https://github.com/JamDevLab/navidrome-checker/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/JamDevLab/navidrome-checker/releases/tag/v1.0.0
