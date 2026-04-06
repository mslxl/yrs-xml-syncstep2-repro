# `yrs-bug`

Minimal reproduction for a `Yjs` / `Yrs 0.25.0` mismatch when applying a
state-vector diff exported by Yjs to an XML tree rooted at `Y.XmlFragment("doc")`.

Observed behavior:

- Applying the exported updates with `Yjs` ends at `<p><b></b></p>`
- Applying the same updates with `Yrs 0.25.0` ends at `<p><b></b><a></a></p>`

Run it with:

```bash
cd yrs-bug
pnpm install --ignore-workspace
node run.mjs
```

`node run.mjs` exits with a non-zero status when the bug is reproduced. The
GitHub Actions workflow uses that behavior so CI fails while the bug is still present.

You can also run the steps separately:

```bash
cd yrs-bug
node export-from-yjs.mjs
cargo run --manifest-path Cargo.toml
```

Core files:

- `export-from-yjs.mjs`: generates `before-from-yjs.bin` and `diff-from-yjs.bin`
- `src/main.rs`: applies those two updates with `Yrs`
- `run.mjs`: runs the full reproduction

Important note:

- The bug reproduces only when the replacement is exported as a state-vector
  diff via `encodeStateAsUpdate(next, Y.encodeStateVector(left))`
- If the replacement is exported as a direct transaction update instead, this
  minimal example does not reproduce the bug
