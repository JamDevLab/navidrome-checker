# Changelog

[English](CHANGELOG.md) · **Deutsch**

Alle wichtigen Änderungen stehen hier. Das Format folgt [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), die Versionsnummern folgen [Semantic Versioning](https://semver.org/lang/de/).

## [Unreleased]

## [1.0.1] - 2026-12-30

### Behoben

- Firefox: Eine Serveradresse mit Port, etwa `http://nas.local:4533`, ließ sich nicht speichern.
- Antwortet der Server nicht, erscheint nach 15 Sekunden ein Fehler.
- Das Symbol in der Leiste zeigt bei schnellen Songwechseln nicht mehr das Ergebnis des vorigen Songs.
- Wunschliste als CSV: Songtitel, die mit `=`, `+`, `-` oder `@` beginnen, liest die Tabellenkalkulation nicht mehr als Formel.

### Geändert

- Die Einstellungsseite nutzt in einem normalen Browser-Tab zwei Spalten und passt so ohne Scrollen auf den Bildschirm.
- Die Lizenz ist jetzt Apache-2.0 (vorher AGPL-3.0-or-later). Die Beitragsvereinbarung (CLA) entfällt. Frühere Releases bleiben unter ihrer Lizenz.

## [1.0.0] - 2026-12-06

### Neu
- Zeigt, ob der Song, der auf einer Musikseite läuft, schon in deiner Navidrome-Bibliothek ist, als Knopf auf der Seite und als Badge am Symbol in der Werkzeugleiste (Chrome und Firefox).
- Abgleich über bereinigten Titel und Artist: ignoriert Groß-/Kleinschreibung, Akzente, „feat.“, „Remastered“, „Official Video“ und ähnliche Zusätze.
- Der Status-Knopf lässt sich in jede Ecke der Seite setzen und gibt es in drei Stilen: dunkel (wie Navidrome), hell oder gefüllt (Einstellungen).
- Album-Check: ob das Album des laufenden Songs in Navidrome ist und mit wie vielen Titeln.
- Link zum Album in der Navidrome-Weboberfläche.
- Wunschliste für fehlende Songs, als CSV exportierbar.
- Unterstützte Seiten: YouTube Music, Spotify, Deezer, Tidal, SoundCloud, Bandcamp, Apple Music, monochrome.tf, dazu eigene Seiten in den Einstellungen.
- Anmeldung mit OpenSubsonic-API-Key (Navidrome 0.65 oder neuer) oder mit Benutzername und Passwort (Subsonic-Token-Anmeldung: gespeichert wird nur ein gesalzenes Token, nie das Passwort).
- Jede eingebaute Seite lässt sich in den Einstellungen abschalten.

[Unreleased]: https://github.com/JamDevLab/navidrome-checker/compare/v1.0.1...HEAD
[1.0.1]: https://github.com/JamDevLab/navidrome-checker/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/JamDevLab/navidrome-checker/releases/tag/v1.0.0
