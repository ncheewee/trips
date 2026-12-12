# Tripie ✈️

_(repo and URL stay `trips`)_

A fast, offline-capable PWA showing trips on a beautiful day-by-day timeline. Live: https://ncheewee.github.io/trips/

- **Owner view** (`?trip=<id>`): confirmation numbers (tap to copy), one-tap *Open booking email*, maps, tap-to-call, Add item, Export JSON, .ics calendar.
- **Share view** (`?trip=<id>&view=share`): read-only for family/friends; hides Gmail links, confirmation numbers and private notes.
- Install: open in Safari/Chrome → *Add to Home Screen*.

## Family ideas & votes
Both views show a live **💡 Ideas** tray (any-day ideas) plus **＋ Suggest** on every day. Family add ideas (what / day / time of day / note / name) and tap 👍 to vote; names are remembered per device. Owner view adds **Add to Plan** (slots it into that day as a soft *Plan* card), **Move day**, **Back to idea**, **Dismiss** and a *Dismissed* list to restore. Data lives in Supabase project *Second Brain* (tables tripie_suggestions and tripie_votes, RLS on, publishable key only); a copy is cached in localStorage for offline. Refreshes on focus and every 30s.

## Accordion cards & photos
Cards load as headline rows (time, title, thumbnail, 👍 on ideas) and unfold on tap; **Expand all / Collapse all** sits under the Ideas tray. Items may carry optional photos and links, shown in the unfolded body:
photos: [{src, alt, credit, creditUrl}] (files in images/korea-dec-2026/, ≤900px WebP) and links: [{label, url}]. Photos are listing photos from the booked Airbnbs, or Wikimedia Commons (CC BY / CC BY-SA, credited under each photo). Keep confirmations, PINs and phone numbers out of photo names and alt text.

## Data & privacy
Trips live in `data/trips.json`. **The repo is public** — never put PINs, prices or payment details there. Private notes entered in the app stay in this device's `localStorage` only.

## Adding trips
1. **In the app:** open a trip → *Add item* (saved on this device) → *Export JSON* → replace `data/trips.json` and commit.
2. **Ask Grok Bot:** "add my booking to trips" — Grok Bot edits `data/trips.json` (from the confirmation email) and pushes; Pages redeploys in ~1 min.

Item fields: `id, type (flight|hotel-checkin|hotel-checkout|event|train|food|place|plan), plan (true = tentative, shows a dashed "Plan" tag), icon (optional emoji override), title, subtitle, start (ISO with offset), end (optional, used for .ics), tz, address, phone, phoneDisplay, provider, confirmation, emailUrl, note, allTrip`.

## Check inbox (owner)
Home → **📥 Check inbox** POSTs `{"source":"trips-app","requestedAt":"<iso>"}` to your Grok Bot routine webhook (set once via ⚙︎ — URL and sender key live in this device's localStorage only). The key is sent as `Authorization: Bearer`, `X-Webhook-Key` and `X-Sender-Key`. If CORS blocks the request, it retries as `no-cors` (key passed as `?key=`). The app then polls `data/trips.json` every 20s for 5 min and refreshes when it changes. `data/scan-state.json` records the last scan.

## Images & themes
Each trip may set `image` (path prefix; app loads `<image>-hero.webp` 1600px and `<image>-card.webp` 800px) and `theme` `{accent, accent2, tint, chip}`. Trips without them get a hash-based palette and the generic travel image.

Image credits (all from Wikimedia Commons, stored in `img/`, resized/converted to WebP):
- Tokyo — "Minato City, Tokyo, Japan (Night)" by David Kernan, CC BY 4.0 — https://commons.wikimedia.org/wiki/File:Minato_City,_Tokyo,_Japan_(Night).jpg
- Korea — "Gwangan Bridge seen Marine City at Night 02" by Jeena Paradies, Public domain — https://commons.wikimedia.org/wiki/File:Gwangan_Bridge_seen_Marine_City_at_Night_02.jpg
- Generic — "Sunset view from an airplane window above the clouds" by Salwa F, CC0 — https://commons.wikimedia.org/wiki/File:Sunset_view_from_an_airplane_window_above_the_clouds.jpg

## Install troubleshooting (Android Chrome)
"Already installed / Open in app" is Chrome's own message: a WebAPK with the same manifest id is on the phone. Uninstall old Trips/2048 icons (long-press → App info → Uninstall), then Chrome → Settings → Site settings → All sites → ncheewee.github.io → Clear & reset, reopen and ⋮ → Install app.
