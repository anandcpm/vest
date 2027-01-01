# Vest

Plan your exit before you invest.

An educational, browser-based investment exit strategy simulator. Includes an OCO calculator, Fidelity order examples, and a trailing-stop illustration.

## Run locally

Open `index.html` in your browser. No dependencies, API keys, or build process are required.

## Deploy to GitHub Pages

Create a repository, commit the files at its root on the `main` branch, then select Settings → Pages → Deploy from a branch → `main` → `/(root)` and Save.

Illustrative calculations only; the app is not connected to a brokerage or live market data.

## Testing link previews

After deployment, open [Vest](https://anandcpm.github.io/vest/) and the
[preview image](https://anandcpm.github.io/vest/assets/og-image.png) in a private window.
Both should load without signing in.

- **iMessage and WhatsApp** — Paste `https://anandcpm.github.io/vest/` into a new message in each app. Wait for the preview and check that the logo and headline survive a square crop.
- **Slack** — Paste the URL into a private test channel with link previews enabled. Check the title, description, and image when the link expands.
- **LinkedIn** — Enter the URL in [Post Inspector](https://www.linkedin.com/post-inspector/) and select **Inspect** to review the fetched card.

Platforms may cache older previews and show different fields. Check the deployed page source and image before retrying. For future artwork changes, use the same version query on both image URLs in `index.html` to help refresh cached images.
