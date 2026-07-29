<a href="https://github.com/zwpaper/navidrome"><img src="resources/logo-192x192.png" alt="Harmion logo" title="Harmion" align="right" height="60px" /></a>

# Harmion

[![License: GPL v3](https://img.shields.io/badge/License-GPL_v3-blue.svg?style=flat-square)](LICENSE)
[![Contributor Covenant](https://img.shields.io/badge/Contributor%20Covenant-v2.0-ff69b4.svg?style=flat-square)](CODE_OF_CONDUCT.md)

Harmion is an open-source, web-based music collection server and streamer. It gives you the freedom to listen
to your music collection from a browser or a compatible mobile client.

## Fork and license notice

Harmion is a modified fork of [Navidrome](https://github.com/navidrome/navidrome) and continues development from that
project's source code. Harmion is an independent project and is not an official Navidrome release.

The original Navidrome code is licensed under the [GNU General Public License version 3](LICENSE), and Harmion's
modified source is distributed under the same license. This README marks the distribution as modified, and the
repository's Git history records the changes and their dates. When conveying modified or binary copies, the GPL-3.0
terms apply, including the requirements concerning license notices and Corresponding Source. This notice does not
replace the license terms; see the bundled [LICENSE](LICENSE) and the
[upstream Navidrome repository](https://github.com/navidrome/navidrome) for the original project.

For compatibility with existing installations, some technical identifiers still use the legacy `navidrome` name,
including the executable, `navidrome.toml`, database paths, and `ND_` environment variables.

**Development note:** The `main` branch may be unstable during development. Use the
[Harmion releases](https://github.com/zwpaper/navidrome/releases) when you need a stable build.

Feedback and contributions are welcome in the
[Harmion issue tracker](https://github.com/zwpaper/navidrome/issues).

## Installation

Harmion currently retains Navidrome's command, configuration-file, and environment-variable interfaces. The
[upstream installation documentation](https://www.navidrome.org/docs/installation/) therefore remains a useful
reference, but Harmion-specific releases and behavior may differ.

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

Harmion includes the translations inherited from Navidrome. See the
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
