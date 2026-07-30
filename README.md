<a href="https://github.com/zwpaper/harmion"><img src="resources/logo-192x192.png" alt="Harmion logo" title="Harmion" align="right" height="60px" /></a>

# Harmion

[![Contributor Covenant](https://img.shields.io/badge/Contributor%20Covenant-v2.0-ff69b4.svg?style=flat-square)](CODE_OF_CONDUCT.md)

Harmion is an open-source, web-based music collection server and streamer. It gives you the freedom to listen
to your music collection from a browser or a compatible mobile client.

**Development note:** The `main` branch may be unstable during development. Use the
[Harmion releases](https://github.com/zwpaper/harmion/releases) when you need a stable build.

Feedback and contributions are welcome in the
[Harmion issue tracker](https://github.com/zwpaper/harmion/issues).

## Installation

Use the `harmion` executable, `harmion.toml` configuration file, and `HARMION_` environment-variable prefix.
The [upstream installation documentation](https://www.navidrome.org/docs/installation/) remains useful for general
deployment concepts, but its product names, commands, paths, images, and environment variables must be adapted for
Harmion.

## Features
 
 - Handles very **large music collections**
 - Streams virtually **any audio format** available
 - Reads and uses all your beautifully curated **metadata**
 - Great support for **compilations** (Various Artists albums) and **box sets** (multi-disc albums)
 - **Multi-user**, each user has their own play counts, playlists, favourites, etc...
 - Very **low resource usage**
 - **Multi-platform**, runs on macOS, Linux and Windows. **Docker** images are also provided
 - Ready to use binaries for all major platforms, including **Raspberry Pi**
 - Automatically **monitors your library** for changes, importing new files and reloading new metadata 
 - Supports **lyrics** from sidecar .ttml, .yaml/.yml Lyricsfile, .elrc, .lrc, .srt, .txt files and embedded TTML, Enhanced LRC, LRC, SRT, and plain-text tags (via `lyricspriority`)
 - **Themeable**, modern and responsive **Web interface** based on [Material UI](https://material-ui.com)
 - **Compatible** with Subsonic/Madsonic/Airsonic [clients](https://www.navidrome.org/docs/overview/#apps)
 - **Transcoding** on the fly. Can be set per user/player. **Opus encoding is supported**
 - Translated to **various languages**

## Translations

Harmion includes translations inherited from Navidrome. See the
[upstream translation documentation](https://www.navidrome.org/docs/developers/translations/) for details about the
shared translation format and workflow.

<a href="https://poeditor.com/"> 
<img height="32" src="https://github.com/user-attachments/assets/c19b1d2b-01e1-4682-a007-12356c42147c">
</a>

## Documentation

Much of the [Navidrome documentation](https://www.navidrome.org/docs/) also applies to Harmion's inherited features.
Useful upstream references include:

- [Overview](https://www.navidrome.org/docs/overview/)
- [Installation](https://www.navidrome.org/docs/installation/)
  - [Docker](https://www.navidrome.org/docs/installation/docker/)
  - [Binaries](https://www.navidrome.org/docs/installation/pre-built-binaries/)
  - [Build from source](https://www.navidrome.org/docs/installation/build-from-source/)
- [Development](https://www.navidrome.org/docs/developers/)
- [Subsonic API Compatibility](https://www.navidrome.org/docs/developers/subsonic-api/)

## Screenshots

These screenshots come from the upstream Navidrome project and may differ from the current Harmion interface.

<p align="left">
    <img height="550" src="https://raw.githubusercontent.com/navidrome/navidrome/master/.github/screenshots/ss-mobile-login.png">
    <img height="550" src="https://raw.githubusercontent.com/navidrome/navidrome/master/.github/screenshots/ss-mobile-player.png">
    <img height="550" src="https://raw.githubusercontent.com/navidrome/navidrome/master/.github/screenshots/ss-mobile-album-view.png">
    <img width="550" src="https://raw.githubusercontent.com/navidrome/navidrome/master/.github/screenshots/ss-desktop-player.png">
</p>

## Fork notice

Harmion is a modified fork of [Navidrome](https://github.com/navidrome/navidrome) and continues development from that
project's source code. Harmion is an independent project and is not an official Navidrome release.

This README marks Harmion as a modified distribution, and the repository's Git history records the changes and their
dates. The applicable license terms are included in [LICENSE](LICENSE).
