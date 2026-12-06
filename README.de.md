<div align="center">

<img src="docs/icon.svg" width="96" alt="">

# Navidrome Checker

### Already in your library?

[English](README.md) · **Deutsch**

[![Release](https://img.shields.io/github/v/release/JamDevLab/navidrome-checker)](https://github.com/JamDevLab/navidrome-checker/releases/latest)
[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue)](LICENSE)
[![CI](https://github.com/JamDevLab/navidrome-checker/actions/workflows/ci.yml/badge.svg)](https://github.com/JamDevLab/navidrome-checker/actions/workflows/ci.yml)

</div>

Eine Browser-Erweiterung für Chrome und Firefox, die zeigt, ob der Song, der gerade auf Spotify, YouTube Music, Deezer oder einer anderen Musikseite läuft, schon in deiner selbst gehosteten [Navidrome](https://www.navidrome.org)-Bibliothek ist. Entdeckst du beim Streamen neue Musik, siehst du sofort, welche Songs in deiner eigenen Sammlung noch fehlen.

![Musikseite mit dem Status-Knopf und dem Popup der Erweiterung: Song in Navidrome gefunden](docs/screenshots/de/overview.png)

## Funktionen

- Ein kleiner Knopf auf der Musikseite und ein Badge am Symbol in der Werkzeugleiste zeigen das Ergebnis für den laufenden Song: ✓ in Navidrome, ✗ fehlt.
- Vergleicht Titel und Artist, eine Coverversion von jemand anderem zählt also nicht. Groß-/Kleinschreibung, Akzente, „feat.“, „Remastered 2011“, „(Official Video)“ und ähnliche Zusätze werden ignoriert.
- Album-Check: Das Popup zeigt auch, ob das Album in Navidrome ist und mit wie vielen Titeln.
- Klick auf ✓ öffnet das Album in der Navidrome-Weboberfläche.
- Klick auf ✗ setzt den Song auf eine Wunschliste; das Popup zeigt die Liste und exportiert sie als CSV.
- Läuft auf YouTube Music, Spotify, Deezer, Tidal, SoundCloud, Bandcamp, Apple Music und monochrome.tf. Weitere Seiten lassen sich in den Einstellungen eintragen.
- Läuft mit Navidrome und sollte auch mit anderen Subsonic-kompatiblen Servern laufen (genutzt werden nur `search3` und `ping`).
- Texte auf Englisch oder Deutsch, je nach Browsersprache.

## Datenschutz

- Die Erweiterung hat keine Werbung, kein Tracking und keine Statistik. Titel, Artist und Album gehen nur an den Navidrome-Server, den du einträgst.
- Am besten meldest du dich mit einem API-Key aus Navidrome an (ab 0.65). Du kannst ihn einzeln sperren, ohne dein Passwort zu ändern.
- Bei Benutzername und Passwort wird das Passwort selbst nicht gespeichert: Die Einstellungsseite berechnet daraus ein gesalzenes Token (Subsonic-Token-Anmeldung) und speichert nur dieses.
- Key und Token bleiben im lokalen Erweiterungsspeicher des Browsers und werden nicht synchronisiert.
- Die Erweiterung bekommt nur Zugriff auf deine Navidrome-Adresse und die weiteren Seiten, die du einträgst, und erst, wenn du es erlaubst.

## Schnellstart

1. Erweiterung in Firefox oder Chrome installieren (siehe [Installation](#installation)).
2. In den Einstellungen der Erweiterung Navidrome-Adresse und einen API-Key (oder Benutzername und Passwort) eintragen (siehe [Einrichtung](#einrichtung)).
3. Auf einer der unterstützten Seiten einen Song abspielen. Nach einem Moment zeigt der Knopf unten rechts ✅ oder ❌. Tabs, die schon vor der Installation offen waren, einmal neu laden.

## Installation

Die neueste Version gibt es auf der [Release-Seite](https://github.com/JamDevLab/navidrome-checker/releases/latest): `navidrome-checker-X.Y.Z.xpi` für Firefox, `navidrome-checker-X.Y.Z.zip` für Chrome, Edge und Brave. Zum Prüfen des Downloads `SHA256SUMS.txt` aus demselben Release daneben legen und `sha256sum -c SHA256SUMS.txt` ausführen.

### Firefox (ab Version 140)

1. In Firefox `about:addons` öffnen.
2. Auf das Zahnrad klicken, *Add-on aus Datei installieren…* wählen und die `.xpi`-Datei auswählen. Die Datei in ein Firefox-Fenster ziehen geht auch.
3. Mit *Hinzufügen* bestätigen. Firefox fragt nach dem Zugriff auf die Musikseiten; erlaube ihn, sonst sieht die Erweiterung nicht, was läuft.
4. Optional: In der Werkzeugleiste auf das Puzzle-Symbol klicken, dann auf das Zahnrad neben *Navidrome Checker* und *An Symbolleiste anheften* wählen.

Mozilla hat die Datei signiert, die Erweiterung bleibt also auch nach einem Neustart installiert. Für ein Update die neue `.xpi` genauso installieren.

### Chrome, Edge und Brave

Chrome installiert Erweiterungen ohne Nachfrage nur aus seinem Store, deshalb wird diese hier „entpackt“ geladen:

1. Die `.zip` in einen Ordner entpacken, den du behältst, z. B. `Dokumente/navidrome-checker`. Der Browser lädt die Erweiterung aus diesem Ordner; löschst du ihn, ist die Erweiterung weg.
2. `chrome://extensions` öffnen (Edge: `edge://extensions`, Brave: `brave://extensions`).
3. Oben rechts den *Entwicklermodus* einschalten.
4. *Entpackte Erweiterung laden* klicken und den entpackten Ordner wählen (den mit der `manifest.json` darin).
5. Optional: In der Werkzeugleiste auf das Puzzle-Symbol klicken und die Erweiterung anheften.

Für ein Update den Inhalt des Ordners durch die neue `.zip` ersetzen und in `chrome://extensions` auf der Karte der Erweiterung auf den Neuladen-Pfeil klicken. Deine Einstellungen bleiben erhalten.

## Einrichtung

1. Auf das Symbol der Erweiterung klicken, dann auf das Zahnrad (oder in Firefox: `about:addons` → die Erweiterung → *Einstellungen*).
2. Die Navidrome-Adresse so eintragen, wie sie in der Adresszeile des Browsers steht, z. B. `https://music.example.org`.
3. Anmeldung wählen: Ab Navidrome 0.65 in Navidrome einen API-Key für diese Erweiterung anlegen und einfügen; bei älteren Versionen Benutzername und Passwort eintragen.
4. *Speichern* klicken. Der Browser fragt, ob die Erweiterung auf diese Adresse zugreifen darf; erlaube es, sonst erreicht die Erweiterung Navidrome nicht.
5. Mit *Verbindung testen* die Anmeldung prüfen.

| Einstellung | Bedeutung |
|---|---|
| Navidrome-Adresse | z. B. `https://music.example.org` oder `http://nas.local:4533` |
| Anmeldung | API-Key (Navidrome 0.65+) oder Benutzername und Passwort; vom Passwort wird nur ein daraus berechnetes Token gespeichert |
| Status-Knopf anzeigen | aus = nur das Badge am Symbol in der Werkzeugleiste |
| Stil | dunkel (wie Navidrome, Standard), hell mit farbigem Ring oder gefüllt in der Statusfarbe |
| Position des Status-Knopfs | unten rechts (Standard), unten links, oben rechts oder oben links, falls er ein Bedienelement des Players verdeckt |
| Seiten | Haken bei einer eingebauten Seite entfernen, um die Erweiterung dort abzuschalten |
| Weitere Seiten | eine pro Zeile, z. B. `player.example.com`; beim Speichern fragt der Browser nach dem Zugriff |

Weitere Seiten funktionieren, wenn ihr Player den Song über die [Media-Session-API](https://developer.mozilla.org/de/docs/Web/API/Media_Session_API) an den Browser meldet. Das machen die meisten Web-Player, weil damit die Mediensteuerung des Betriebssystems gefüllt wird.

![Einstellungen](docs/screenshots/de/settings.png)

### Grenzen

- Die Erweiterung vergleicht nur Namen. Einen sehr anders geschriebenen Titel findet sie nicht, und eine Live-Version kann als gefunden gelten, wenn du nur die Studioversion hast.
- Der Album-Check sucht ein Album mit gleichem Namen und Artist; ob jeder Titel des Streaming-Albums in deiner Kopie ist, sieht er nicht.
- Die Wunschliste liegt im Erweiterungsspeicher des Browsers. Wird die Erweiterung entfernt, ist sie weg; exportiere sie deshalb ab und zu als CSV.

## Entwicklung

Voraussetzungen: Node.js 20 oder neuer (nur für Tests und Skripte, keine npm-Pakete), Google Chrome oder Chromium für die Grafiken.

```sh
npm test
```

Chrome: den Ordner selbst als entpackte Erweiterung laden (*Entpackte Erweiterung laden*), es gibt keinen Build-Schritt. Firefox kennt keine Service Worker für Erweiterungen und braucht ein leicht anderes Manifest: `npm run firefox` ausführen, dann `about:debugging` → *Temporäres Add-on laden* → `.tools/firefox/manifest.json`.

### Screenshots und Grafiken

```sh
npm run icons
npm run screenshots
npm run social
```

Die Icons entstehen aus `docs/icon.svg`. Die Screenshots zeigen das echte Popup und die echte Einstellungsseite mit erfundenen Demo-Daten und einer nachgebauten Browser-API, gerendert in headless Chrome.

### Release

Version in `manifest.json` und `package.json` erhöhen, beide CHANGELOGs aktualisieren, Tag `vX.Y.Z` setzen. Der Release-Workflow führt die Tests aus und veröffentlicht sofort die ZIP mit Prüfsummen. Danach baut `firefox-xpi.yml` aus genau dieser ZIP die Firefox-Kopie, lässt sie auf addons.mozilla.org signieren (nicht gelistet; braucht die Secrets `AMO_JWT_ISSUER` und `AMO_JWT_SECRET`) und hängt die XPI an. Mozillas Freigabe kann Stunden dauern; gibt der Workflow auf, später von Hand neu starten (*Actions → Firefox XPI → Run workflow*, mit dem Tag).

### Projektstruktur

- `src/core.js`: reine Logik (Titel bereinigen, Abgleich, Subsonic-URLs, Token, MD5, Wunschliste, CSV), getestet in `test/`
- `src/background.js`: fragt Navidrome, setzt das Badge, registriert die weiteren Seiten
- `src/content.js`: liest den laufenden Song über die Media-Session-API, zeigt den Knopf
- `src/popup.*`, `src/options.*`: Popup und Einstellungsseite
- `_locales/`: englische und deutsche Texte
- `tools/`: Skripte für Icons, Screenshots und Social Preview

## Mitwirken

Issues und Pull Requests sind willkommen, siehe [CONTRIBUTING.md](CONTRIBUTING.md) und den [Verhaltenskodex](CODE_OF_CONDUCT.md). Sicherheitsprobleme bitte vertraulich melden, wie in [SECURITY.md](SECURITY.md) beschrieben.

## KI-Unterstützung

Dieses Projekt wurde mit Hilfe von KI-Werkzeugen (Claude von Anthropic) entwickelt. Der Maintainer hat die Anforderungen festgelegt, die Designentscheidungen getroffen und die Ergebnisse geprüft und getestet. Der Code ist durch automatische Tests abgedeckt (`npm test`), aber nicht unabhängig geprüft. Prüfe ihn selbst oder lass ihn prüfen, bevor du ihn mit deinem Navidrome-API-Key oder Passwort nutzt. Fehler bitte als Issue, Sicherheitslücken privat melden (siehe [SECURITY.md](SECURITY.md)).

## Lizenz

Navidrome Checker steht unter der [GNU Affero General Public License v3.0](LICENSE) oder später (AGPL-3.0-or-later). Copyright (C) 2026 JamDevLab.

### Marken

Navidrome ist ein unabhängiges Open-Source-Projekt. Spotify, YouTube Music, Deezer, Tidal, SoundCloud, Bandcamp und Apple Music sind Marken ihrer jeweiligen Inhaber. Dieses Projekt steht mit keinem von ihnen in Verbindung und wird von keinem unterstützt.
