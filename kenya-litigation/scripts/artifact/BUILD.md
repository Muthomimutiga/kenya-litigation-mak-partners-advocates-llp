# Building the Litigation Brief artifact

## What the artifact is

The Litigation Brief is the CoWork live artifact for this plugin. It is a self-contained HTML file assembled from three parts: the shared kit shell (`store/artifact-kit/shell/shell-template.html`), the shared runtime (`store/artifact-kit/shell/kit.js`), and this plugin's domain view (`scripts/artifact/view.js`). The shell provides the firm masthead, the fetch layer, and error handling. The view supplies the litigation queries, shape logic, and section HTML. The built file (`scripts/assets/artifact-template.html`) still carries `__TOKEN__` placeholders. Those are filled with the firm's real IDs at install time.

## Build command

Rebuild `assets/artifact-template.html` whenever `view.js` or `meta.json` changes. Run from the plugin's `scripts/` directory:

```bash
cd /Users/astalavista/Desktop/Claude/store/plugins/kenya-litigation-mak-marketplace/kenya-litigation/scripts
node ../../../../artifact-kit/build-artifact.js \
  artifact/view.js \
  artifact/meta.json \
  assets/artifact-template.html
```

`build-artifact.js` inlines `kit.js` and `view.js` into the shell template, substitutes the `meta.json` fields (name, description, tools, title), and writes the output. Tokens are left in place for install-time substitution.

## Local preview and verification

Before reporting the build done, render a preview with mock data. Run from `scripts/artifact/`:

```bash
cd /Users/astalavista/Desktop/Claude/store/plugins/kenya-litigation-mak-marketplace/kenya-litigation/scripts/artifact
node render-preview.js
```

This resolves the install tokens with demo values, injects a fake `window.cowork.callMcpTool` that routes to `../brief/mock-data.js`, and writes `preview.html`. The shell's real query and render path runs against the mock data. Open `preview.html` in a browser to visually check the artifact. This is the verify-before-done gate.

## Install (`/setup-brief`)

`/setup-brief` discovers the firm's real Airtable base, table, field, and server IDs, writes the full token map to `/tmp/brief-ids.json`, then generates the artifact directly into the CoWork session outputs so CoWork registers it as a live artifact:

```bash
cd ${CLAUDE_PLUGIN_ROOT}/scripts && node artifact/apply-ids.js assets/artifact-template.html /tmp/brief-ids.json /sessions/${SESSION_ID}/mnt/outputs/the-litigation-brief.html
```

Note: this step was recently repointed from the older `brief-template.html` to the kit-built `assets/artifact-template.html`. The artifact must be opened inside CoWork, not a browser; it connects live to the base each time it opens.

## Token filling

`apply-ids.js` resolves every `__TOKEN__` by plain string replacement from the map (`out.split(k).join(v)` for each entry). After substitution it scans for any remaining `__UPPER_CASE__` token and throws `unmapped token: <name>` if one is left, so a missed ID fails loudly rather than shipping a broken artifact. The `__GMAIL_UUID_ABSENT__` and `__GCAL_UUID_ABSENT__` sentinels are intentional and are ignored by that check.

## MAK dark house theme (this copy only)

This MAK marketplace copy ships the Litigation Brief in MAK & Partners' dark house theme (warm charcoal, gold accent, MAK logo masthead) instead of the neutral cream default. The theme lives in `assets/mak-theme.css` and the cream/gold logo in `assets/mak-logo-cream.png`. It is applied by `artifact/apply-mak-theme.js`, which injects a `<style id="mak-theme">` block (with the logo inlined as a data URI) before `</head>` in `assets/artifact-template.html`. The block overrides the shell `:root` variables and the runtime component colors, scoping component rules with `.wrap` so they win on specificity over the runtime-injected `DOMAIN_STYLES`.

The theme is baked into the committed `artifact-template.html`, so `/setup-brief` installs it dark with no extra step. But `build-artifact.js` regenerates the template from the shell and drops the theme, so whenever you rebuild, re-apply it:

```bash
cd /Users/astalavista/Desktop/Claude/store/plugins/kenya-litigation-mak-marketplace/kenya-litigation/scripts
node ../../../../artifact-kit/build-artifact.js artifact/view.js artifact/meta.json assets/artifact-template.html
node artifact/apply-mak-theme.js            # re-bake the MAK theme + logo
node artifact/render-preview.js             # preview.html renders themed with mock data
```

`apply-mak-theme.js` is idempotent: re-running replaces the existing block rather than stacking a second one. To edit the palette, change `assets/mak-theme.css` and re-run it. This theme is MAK only; the other litigation copies keep the cream default.
