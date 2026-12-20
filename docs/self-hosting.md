# Host QRScout

Use Node 24 and run `npm ci`. Build with `BASE_PATH=/ npm run build` for a domain root, or set a path with both slashes such as `/scout/`. The default remains `/QRScout/`. Upload the contents of dist to that path on an HTTPS static host. For Pages select GitHub Actions as the publishing source and set the repository variable BASE_PATH if necessary.

For a local test run `BASE_PATH=/ npm run preview` after a root build. PR preview artifacts also use the root path. Extract them and serve with `python3 -m http.server 8080 --bind 127.0.0.1` from the extracted directory. Only run previews from changes you trust.

Verify the manifest, schema, app icons and offline reload at the intended URL. Keep the previous site artifact for rollback. A different origin has separate browser storage.

## Optional schedule lookup

Add the repository secret `TBA_API_KEY` (your [TBA read key](https://www.thebluealliance.com/account)) and the repository variable `TBA_EVENT_KEY` (an event key such as `2026mnmi`) under Settings, Secrets and variables, Actions. The deploy workflow passes them to the build as `VITE_TBA_API_KEY` and `VITE_TBA_EVENT_KEY`. With both set, **Prefill Match Data** loads that event's schedule directly, which powers automatic team selection from the assigned station. To change events, update the `TBA_EVENT_KEY` variable and re-run the deploy workflow. A schedule saved from a different event is discarded on the next load.

Vite inlines these values into the published JavaScript, so anyone who opens the site can read the key. Use a dedicated read-only key made for this site, never one tied to other uses, and rotate it if it is abused. PR previews and local builds do not receive the secrets.

If the secrets are not set, the app falls back to asking for a read key once per tab and picking the event from the team's events. Before handoff revoke the build key and remove both repository secrets, then audit remaining integrations and deploy keys.
