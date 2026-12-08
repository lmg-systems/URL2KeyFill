# LMG-Systems Design System — Studio module (vendored copy)

The look and the controls of the Studio Rack interface come from the Studio module of
the LMG-Systems Design System: the graphite chassis, keys, LEDs, monitor, drawers and
fields, and the `<gain-slider>`, `<audio-level-meter>` and `<studio-button>` elements.
The module is shared with the twin application (SwitcherHUB) so both keep the same look.

| File | Contents |
| --- | --- |
| `lg-design-system-studio.css` | All paint and generic layout, scoped under `.lg-studio` |
| `lg-design-system-studio.js` | The three custom elements and generic behaviours |

**Do not edit these files here.** The master copy lives in the Design System; changes
are made there, the `LG-DS-STUDIO-BUILD` stamp is raised in both files, and the copy is
refreshed here.

## How the application uses it

The native WKWebView loads one local file under a policy that forbids external
resources, so `tools/sync-ui-controls.py` copies both files into the `GENERATED STUDIO
MODULE` blocks of `assets/interface.html`. Do not edit those blocks by hand.

```sh
python3 tools/sync-ui-controls.py                 # embed the vendored copy
python3 tools/sync-ui-controls.py --check         # fail if the interface is stale
python3 tools/sync-ui-controls.py --vendor DIR    # refresh from a Design System checkout, then embed
```

The build and CTest (`ui_controls_sources`) run the check, so a stale interface cannot
be compiled silently.

The root element of the interface is `<div id="studio-refined" class="lg-studio sr-rack">`.
The stylesheets that remain in `assets/interface.html` hold only what belongs to this
application: window dragging (`-webkit-app-region`), focus handling and the placement of
its own panels. Their `#studio-refined` selectors outrank the module, so a rule added
there overrides the shared look: add one only for something this application alone needs.

## Testing

```sh
python3 tools/preview-ui-controls.py
```

Open http://127.0.0.1:8767/interface.html and run "Testar controlos". The page serves the
real interface with a simulated bridge and never opens devices. The tests cover gain
commands, scale markers, mono/mute, dimensions, centring and that native buttons and
`<studio-button>` share the same finish.
