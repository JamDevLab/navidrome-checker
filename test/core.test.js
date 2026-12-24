import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
    md5, makeToken, serverBase, originPattern, apiUrl, albumLink, subsonicBody,
    cleanTitle, cleanArtist, normalize, searchQueries, authParams, patternHost, isDisabled, artistMatches, findSong, findAlbum, parseSites, addWish, toCsv,
} from "../src/core.js";

const json = path => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const search = json("fixtures/search3.json")["subsonic-response"].searchResult3;

test("md5 matches the RFC 1321 test suite", () => {
    assert.equal(md5(""), "d41d8cd98f00b204e9800998ecf8427e");
    assert.equal(md5("a"), "0cc175b9c0f1b6a831c399e269772661");
    assert.equal(md5("abc"), "900150983cd24fb0d6963f7d28e17f72");
    assert.equal(md5("message digest"), "f96b697d7cb7938d525a2f31aaf161d0");
    assert.equal(md5("abcdefghijklmnopqrstuvwxyz"), "c3fcd3d76192e4007dfb496cca67e13b");
    assert.equal(md5("12345678901234567890123456789012345678901234567890123456789012345678901234567890"), "57edf4a22be3c955ac49da2e2107b67a");
    assert.equal(md5("ä"), "8419b71c87a225a2c70b50486fbee545"); // UTF-8 bytes, as the server hashes them
});

test("token is md5(password + salt) as in the Subsonic docs", () => {
    assert.equal(makeToken("sesame", "c19b2d"), "26719a1196d2a940705a59634eb18eab");
});

test("serverBase trims slashes and rejects other schemes", () => {
    assert.equal(serverBase(" https://music.example.org/ "), "https://music.example.org");
    assert.equal(serverBase("http://nas.local:4533/navidrome//"), "http://nas.local:4533/navidrome");
    assert.throws(() => serverBase("ftp://x.org"));
    assert.throws(() => serverBase("not a url"));
    assert.equal(originPattern("http://nas.local:4533/navidrome"), "http://nas.local/*");
});

test("apiUrl uses token auth and never a password", () => {
    const url = new URL(apiUrl("https://m.example.org", authParams({ user: "me", token: "t0k", salt: "s4lt" }), "search3", { query: "a&b", songCount: 20 }));
    assert.equal(url.pathname, "/rest/search3");
    assert.equal(url.searchParams.get("query"), "a&b");
    assert.equal(url.searchParams.get("t"), "t0k");
    assert.equal(url.searchParams.get("f"), "json");
    assert.equal(url.searchParams.has("p"), false);
    assert.equal(albumLink("https://m.example.org", "al 1"), "https://m.example.org/app/#/album/al%201/show");
});

test("authParams: API key alone, or user with token", () => {
    assert.deepEqual(authParams({ authMode: "apiKey", apiKey: "nds_k", user: "me", token: "t" }), { apiKey: "nds_k" }); // no "u": error 43
    assert.equal(authParams({ authMode: "apiKey", apiKey: "" }), null);
    assert.deepEqual(authParams({ authMode: "password", user: "me", token: "t", salt: "s" }), { u: "me", t: "t", s: "s" });
    assert.deepEqual(authParams({ user: "me", token: "t", salt: "s" }), { u: "me", t: "t", s: "s" }); // settings from before API keys
    assert.equal(authParams({ user: "me" }), null);
    const url = new URL(apiUrl("https://m.example.org", { apiKey: "nds_k" }, "ping"));
    assert.equal(url.searchParams.get("apiKey"), "nds_k");
    assert.equal(url.searchParams.has("u"), false);
});

test("switched-off sites", () => {
    assert.equal(patternHost("https://*.bandcamp.com/*"), "*.bandcamp.com");
    assert.equal(patternHost("https://open.spotify.com/*"), "open.spotify.com");
    const off = ["open.spotify.com", "*.bandcamp.com"];
    assert.ok(isDisabled("https://open.spotify.com/track/1", off));
    assert.ok(isDisabled("https://artist.bandcamp.com/album/x", off));
    assert.ok(isDisabled("https://bandcamp.com/", off));
    assert.ok(!isDisabled("https://music.youtube.com/", off));
    assert.ok(!isDisabled("https://notbandcamp.com/", off));
    assert.ok(!isDisabled("https://evil-open.spotify.com.example/", off));
    assert.ok(!isDisabled("not a url", off));
    assert.ok(!isDisabled("https://open.spotify.com/", undefined));
});

test("subsonicBody unwraps ok responses and throws the server error", () => {
    assert.ok(subsonicBody(json("fixtures/search3.json")).searchResult3);
    assert.throws(() => subsonicBody({ "subsonic-response": { status: "failed", error: { code: 40, message: "Wrong username or password" } } }), /Wrong username/);
    assert.throws(() => subsonicBody({ hello: 1 }), /not a Subsonic/);
    assert.throws(() => subsonicBody({ "subsonic-response": { status: "failed", error: { code: 44, message: "x" } } }), e => e.code === 44);
});

test("cleanTitle removes streaming extras", () => {
    assert.equal(cleanTitle("Bohemian Rhapsody - Remastered 2011"), "Bohemian Rhapsody");
    assert.equal(cleanTitle("Song (feat. Someone)"), "Song");
    assert.equal(cleanTitle("Song [Official Video]"), "Song");
    assert.equal(cleanTitle("Song (2015 Remaster)"), "Song");
    assert.equal(cleanTitle("Song - Live at Wembley"), "Song");
    assert.equal(cleanTitle("Song ft. Other"), "Song");
    assert.equal(cleanTitle("Song (Part 2)"), "Song (Part 2)");      // not an extra
    assert.equal(cleanTitle("Rock - Paper - Scissors"), "Rock - Paper - Scissors");
    assert.equal(cleanArtist("Daft Punk - Topic"), "Daft Punk");
});

test("normalize ignores case, accents, punctuation, & and leading The", () => {
    assert.equal(normalize("Beyoncé"), "beyonce");
    assert.equal(normalize("The Beatles"), "beatles");
    assert.equal(normalize("Simon & Garfunkel"), normalize("Simon and Garfunkel"));
    assert.equal(normalize("Don't Stop Me Now!"), "don t stop me now");
    assert.equal(normalize("Motörhead"), "motorhead");
    assert.equal(normalize("坂本龍一"), "坂本龍一");
});

test("artistMatches handles features and lists", () => {
    assert.ok(artistMatches("Daft Punk - Topic", "Daft Punk"));
    assert.ok(artistMatches("Daft Punk, Pharrell Williams", "Daft Punk feat. Pharrell Williams"));
    assert.ok(artistMatches("Pharrell Williams", "Daft Punk feat. Pharrell Williams"));
    assert.ok(artistMatches("The Beatles", "Beatles"));
    assert.ok(artistMatches("", "Anyone"));
    assert.ok(!artistMatches("Metallica", "Megadeth"));
});

test("searchQueries narrows by the first artist, then falls back to the title", () => {
    assert.deepEqual(searchQueries("Intro (Remastered)", "Daft Punk feat. Someone - Topic"), ["Intro daft punk", "Intro"]);
    assert.deepEqual(searchQueries("Intro", ""), ["Intro"]);
    assert.deepEqual(searchQueries("", "Anyone"), []);
});

test("findSong picks title and artist, not just any search hit", () => {
    assert.equal(findSong(search.song, { title: "Get Lucky (feat. Pharrell Williams)", artist: "Daft Punk" }).id, "s1");
    assert.equal(findSong(search.song, { title: "Bohemian Rhapsody - Remastered 2011", artist: "Queen" }).id, "s3");
    // Same title, other artist: the cover in the library is not the song that is playing.
    assert.equal(findSong(search.song, { title: "Hurt", artist: "Nine Inch Nails" }), null);
    assert.equal(findSong(search.song, { title: "Hurt", artist: "Johnny Cash" }).id, "s2");
    assert.equal(findSong([], { title: "x", artist: "y" }), null);
    assert.equal(findSong(undefined, { title: "", artist: "y" }), null);
});

test("findAlbum matches name and artist", () => {
    assert.equal(findAlbum(search.album, { album: "Random Access Memories", artist: "Daft Punk" }).songCount, 13);
    assert.equal(findAlbum(search.album, { album: "A Night at the Opera (2011 Remaster)", artist: "Queen" }).id, "a3");
    assert.equal(findAlbum(search.album, { album: "Random Access Memories", artist: "Someone Else" }), null);
    assert.equal(findAlbum(search.album, { album: "", artist: "Queen" }), null);
});

test("parseSites turns lines into match patterns", () => {
    assert.deepEqual(parseSites("# my players\nplayer.example.com\nhttps://radio.example.org/listen\n*://*.bandcamp.com/*\n\nplayer.example.com"), [
        "https://player.example.com/*",
        "https://radio.example.org/listen",
        "*://*.bandcamp.com/*",
    ]);
    assert.deepEqual(parseSites(""), []);
    assert.throws(() => parseSites("not a site"), /not a site/);
    assert.throws(() => parseSites("ftp://example.com"));
});

test("addWish skips duplicates", () => {
    let list = addWish([], { title: "Song (Remastered)", artist: "Band - Topic", page: "https://x" });
    list = addWish(list, { title: "Song", artist: "band" });
    assert.equal(list.length, 1);
    assert.equal(list[0].artist, "Band");
    assert.match(list[0].added, /^\d{4}-\d\d-\d\d$/);
    assert.equal(addWish(list, { title: "Other", artist: "Band" }).length, 2);
});

test("toCsv escapes quotes, commas and line breaks", () => {
    const csv = toCsv([{ artist: 'A "B", C', title: "Line\nbreak", album: "", page: "", added: "2026-12-06" }]);
    assert.equal(csv, 'artist,title,album,page,added\r\n"A ""B"", C","Line\nbreak",,,2026-12-06\r\n');
});

test("toCsv keeps spreadsheets from running a title as a formula", () => {
    const csv = toCsv([{ artist: "+44", title: '=HYPERLINK("x")', album: "a-b", page: "", added: "" }]);
    assert.equal(csv.split("\r\n")[1], `'+44,"'=HYPERLINK(""x"")",a-b,,`);
});

test("manifest and package.json have the same version", () => {
    assert.equal(json("../manifest.json").version, json("../package.json").version);
});

test("English and German texts have the same keys", () => {
    assert.deepEqual(Object.keys(json("../_locales/de/messages.json")).sort(), Object.keys(json("../_locales/en/messages.json")).sort());
});

test("Firefox build swaps the service worker for background.scripts", async () => {
    const { firefoxManifest } = await import("../tools/build-firefox.mjs");
    const manifest = json("../manifest.json");
    assert.deepEqual(firefoxManifest(manifest).background, { type: "module", scripts: ["src/background.js"] });
    assert.equal(manifest.background.scripts, undefined); // Chrome warns about this MV2 key
});
