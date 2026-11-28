# Pat & Claire wedding site

Plain HTML for GitHub Pages. The full steps are in the Wedding site launch guide.

1. Run `supabase.sql` in the Supabase SQL Editor.
2. Paste your Supabase Project URL and anon key into `config.js`.
3. Test locally with `python3 -m http.server 8000`, then open http://localhost:8000.
4. Push to GitHub and turn on Pages from the `main` branch.

Files
- `index.html` Your Trip, with the password screen
- `rsvp.html`, `guide.html`, `travel.html`, `photos.html`, `songs.html`
- `app.js` the guest list and passwords
- `config.js` Supabase settings
- `dc-lite.js` the small script that renders each page
- `img/` maps and photos

Until `config.js` is filled in, RSVPs and song requests save only on each guest's own device.
