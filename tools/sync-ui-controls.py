#!/usr/bin/env python3
"""Embed the vendored Studio module into the restricted, single-file native interface.

The look and the controls of the interface (graphite chassis, keys, LEDs, monitor,
drawers, <gain-slider>, <audio-level-meter>, <studio-button>) come from the Studio module
of the LMG-Systems Design System. A copy of its two files lives in vendor/lmg-design-system/.
The WKWebView loads one local file under a policy that forbids external resources, so
this tool copies them into the GENERATED blocks of assets/interface.html.

  python3 tools/sync-ui-controls.py                 embed the vendored copy
  python3 tools/sync-ui-controls.py --check         fail if the interface is stale
  python3 tools/sync-ui-controls.py --vendor DIR    refresh the vendored copy from a
                                                    Design System checkout, then embed
"""
from pathlib import Path
import argparse
import re

ROOT = Path(__file__).resolve().parents[1]
VENDOR = ROOT / 'vendor/lmg-design-system'
TARGET = ROOT / 'assets/interface.html'
CSS = 'lmg-design-system-studio.css'
JS = 'lmg-design-system-studio.js'
CSS_START, CSS_END = '<!-- BEGIN GENERATED STUDIO MODULE CSS -->', '<!-- END GENERATED STUDIO MODULE CSS -->'
JS_START, JS_END = '<!-- BEGIN GENERATED STUDIO MODULE JS -->', '<!-- END GENERATED STUDIO MODULE JS -->'
STAMP = re.compile(r'LMG-DS-STUDIO-BUILD: (\S+)')


def replace_block(html, start, end, body):
    if start not in html or end not in html:
        raise SystemExit('Missing ' + start + ' block in assets/interface.html.')
    before, rest = html.split(start, 1)
    _, after = rest.split(end, 1)
    return before + start + '\n' + body + '\n' + end + after


def stamp(text, name):
    match = STAMP.search(text)
    if not match:
        raise SystemExit(name + ' has no LMG-DS-STUDIO-BUILD stamp.')
    return match.group(1)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--check', action='store_true', help='verify only; write nothing')
    parser.add_argument('--vendor', metavar='DIR', type=Path, help='Design System checkout to copy the module from')
    args = parser.parse_args()
    if args.vendor:
        if args.check:
            raise SystemExit('--vendor and --check cannot be combined.')
        for name in (CSS, JS):
            (VENDOR / name).write_text((args.vendor / name).read_text())
    css, js = (VENDOR / CSS).read_text(), (VENDOR / JS).read_text()
    if stamp(css, CSS) != stamp(js, JS):
        raise SystemExit('The vendored CSS and JS come from different builds: ' + stamp(css, CSS) + ' and ' + stamp(js, JS) + '.')
    # Each file is embedded verbatim inside one element; neither may close it early.
    if '</style' in css.lower() or '</script' in js.lower():
        raise SystemExit('The module cannot be embedded: it contains a closing style or script tag.')
    html = TARGET.read_text()
    updated = replace_block(html, CSS_START, CSS_END, '<style>\n' + css + '</style>')
    updated = replace_block(updated, JS_START, JS_END, '<script>\n' + js + '</script>')
    if args.check:
        if updated != html:
            raise SystemExit('assets/interface.html is stale against vendor/lmg-design-system. Run tools/sync-ui-controls.py.')
        print('The interface embeds the vendored Studio module, build ' + stamp(css, CSS) + '.')
    elif updated != html:
        TARGET.write_text(updated)


if __name__ == '__main__':
    main()
