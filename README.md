# Field CRM

The website for Field CRM: customers, field visits with GPS check-in, deals
and tasks. Published at https://arjunbly-cpu.github.io

- `index.html` is the welcome page, with **Launch App**.
- `app.html` is the app itself. Each person's data stays on their own device;
  nothing is sent to this website.
- `privacy.html` and `terms.html` are the privacy policy and terms of use.
- `manifest.json` and `sw.js` let the app be installed and work offline. The
  Microsoft Store version is made from this site with PWABuilder.

On an iPhone or iPad, open the address in Safari, then Share > Add to Home
Screen, and use it from the home-screen icon.

These files are built by `npm run build:site` in the private `Hi`
repository, where the source code lives (`field-crm/website`). To update the
site, copy all the files of a newer build here together.
