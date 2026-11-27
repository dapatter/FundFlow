---
name: API server asset paths in production
description: How to reliably locate static assets from the API server in both dev and production environments
---

## Rule
Never use `process.cwd()` to locate static assets in the API server.

In **production**, the run command is:
```
node --enable-source-maps artifacts/api-server/dist/index.mjs
```
…executed from the **workspace root**, so `process.cwd()` = `/home/runner/workspace/` — NOT `artifacts/api-server/`. Any path like `path.join(process.cwd(), "public/...")` silently fails in production.

## Correct approach
Use `__dirname` (set by the esbuild banner to the `dist/` directory):
```ts
const assetRoot = path.resolve(__dirname, "..", "public");
```
This resolves to `artifacts/api-server/public/` regardless of where the process was launched from.

**Why:** The esbuild banner injects `globalThis.__dirname = __bannerPath.dirname(globalThis.__filename)` so `__dirname` always points to the built file's directory (`dist/`), not the process working directory.

**How to apply:** Any time the API server needs to read a file from its own `public/` or adjacent directory, use `path.resolve(__dirname, "..", "relative-path")` not `path.join(process.cwd(), "relative-path")`.
