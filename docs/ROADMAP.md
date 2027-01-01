# URL2KeyFill — roadmap

This document records the planned evolution of URL2KeyFill. Validation items and
deferred engineering for the current version are tracked in [BACKLOG](BACKLOG.md);
this file covers the larger directions and the decisions still open.

## 1. Finish the English translation (next)

The README, the technical documentation and the main interface are in English. Still in
Portuguese:

- **Built-in diagnostic pages** (`assets/Diagnostics/`): file names
  (`01_Barras_RGB.html`, `02_Escala_de_Cinzentos.html`, ..., `11_Silencio_Digital.html`)
  and the texts they show on screen (for example "GEOMETRIA E MOVIMENTO", "Círculo sem
  deformação..."). These matter most: they go out on SDI.
- **Documents:** `docs/AV-TEST.md`, `assets/branding/README.md` (also the logo file
  names, such as `logo-fundos-claros.*`).
- **Tests and tools:** `tests/UIControls.js`, `tools/av-test/template.html`,
  `tools/av-test/generate.py` (it maps the diagnostic file names).
- `assets/interface.html`: one remaining string.

Points to handle with the translation:

- **Saved sessions** reference diagnostic pages by URL (`u2k://Diagnostics/<file>.html`).
  Renaming the files needs a migration: map the old names to the new ones when a session
  is loaded, so existing layers keep working.
- Update the references in `src/platform/mac/Main.mm` (smoke tests),
  `tools/av-test/generate.py` and `tools/preview-ui-controls.py`.
- The measurement data in `tools/audio-audit/data/` is a record of past runs and keeps
  the old names; no change needed there.
- Run CTest, the Python tests and the native smoke test after the change.

## 2. Shared look with SwitcherHUB

SwitcherHUB, a simulator and proxy for Blackmagic Design ATEM switchers made by
LMG-Systems, is a separate product: both applications work with Blackmagic Design
equipment, but not the same devices. What they share is the "Studio Rack" interface look.

- The Studio Rack look and its controls (`studio-button`, `gain-slider`,
  `audio-level-meter`) now live in the Studio module of the LMG-Systems Design System.
  URL2KeyFill uses a vendored copy (`vendor/lmg-design-system/`), embedded into
  `assets/interface.html` by `tools/sync-ui-controls.py`; the former `components/` folder
  is gone.
- Changes to the shared look are made once, in the Design System, and adopted by both.
- Still to do: SwitcherHUB adopts the same module when it gets its interface.

## 3. Remote interface

Today the interface works only inside the application, by design: the native bridge
accepts only the bundled `assets/interface.html`, and remote control is listed as a
development limit. Opening it to the network is possible, in two steps:

1. **Remote control.** A network API (HTTP + WebSocket) next to, or instead of, the
   WKWebView bridge, serving the same Studio Rack interface to a browser. Requirements:
   authentication from the start, since a remote user could put any URL on air; the
   same URL policy as the local interface; LAN-only by default.
2. **Remote preview.** The local monitor is a native view fed directly from the
   composition, with no image encoding. Seeing it remotely means encoding and streaming
   frames (for example JPEG or WebRTC), which is clearly more work and must not affect
   the SDI timing. To be done after remote control.

## 4. Other platforms

The core (composition, audio, URL policy, image processing, CEF client) is portable C++;
the host is platform-specific.

- **Windows:** native host, trusted interface bridge, COM/DeckLink bootstrap and sandbox
  validation (see BUILD.md and BACKLOG.md).
- **Linux / Raspberry Pi:** possible in principle (a Linux host plus a Linux CEF build),
  but limited by hardware: UltraStudio devices connect over Thunderbolt, which a
  Raspberry Pi does not have; DeckLink support on Linux ARM must be confirmed with
  Blackmagic; and CEF rendering several web layers is demanding for a Pi. Validate with
  real hardware before promising it.

## 5. Distribution

- Developer ID signing, notarization, installer and clean-machine validation for public
  macOS distribution (also in BACKLOG.md).
- Release builds map source and CEF paths to relative ones (`-ffile-prefix-map` in
  `CMakeLists.txt`), so binaries do not carry the build machine's directory names. Keep
  it when changing the build.

## Open decisions

- Where the shared Studio Rack components live, and how both applications consume them.
- Remote access: authentication method, TLS, and whether remote preview is needed.
- Whether a Linux / Raspberry Pi host is worth it, after checking DeckLink support on
  ARM.
