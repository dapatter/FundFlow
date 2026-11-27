---
name: pdfkit esbuild bundling
description: pdfkit and its deps must be externalized in esbuild or the build crashes
---

pdfkit depends on fontkit which depends on @swc/helpers and brotli. These packages use dynamic CJS requires and path traversal that esbuild cannot bundle. The build produces a broken dist that crashes at runtime with `Cannot find module '@swc/helpers/cjs/_define_property.cjs'`.

**How to apply:** Add to the `external` array in `artifacts/api-server/build.mjs`:
`"pdfkit"`, `"fontkit"`, `"linebreak"`, `"unicode-trie"`, `"unicode-properties"`, `"restructure"`, `"dfa"`, `"brotli"`

**Why:** esbuild bundles all imports by default. fontkit's deep CJS dependency tree with @swc/helpers as a peer dep breaks at runtime even though the build succeeds.
