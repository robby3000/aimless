# Aimless — agent entry point

Full maintainer instructions live in `docs/private-agents.md`. That file is
gitignored and manually synchronised between development machines. Read it
before making changes. If it is missing, stop and ask the user rather than
guessing.

Minimum public constraints when the private file is unavailable:

- Zero runtime dependencies: no packages, CDN scripts, framework or bundler.
  Sole exception: Dexie is vendored at `public/lib/dexie.mjs`.
- No map, basemap or tile provider. No accounts, server database or sync.
- Never edit files under `public/lib/engine/`; it is a git submodule.
- Keep asset paths relative; the same build serves from a domain root or a
  subpath.
- Run `npm test`. After any change under `public/`, run `npm run stamp` and
  confirm with `npm run stamp:check`.
- This is a mobile PWA. Desktop verification is not sufficient evidence for
  mobile sharing, saving, service-worker or camera behaviour.
- `docs/` is private and gitignored. Never commit secrets, personal
  infrastructure details, exports or photos.
- Do not push unless the user explicitly asks.
