# PJ Innovations website

## Run on your computer
1. Install Node.js (18 or newer) from nodejs.org.
2. In this folder run:
   - Windows PowerShell: `$env:ADMIN_PASSWORD="your-strong-password"; node server.js`
   - Mac/Linux: `ADMIN_PASSWORD="your-strong-password" node server.js`
3. Website: http://localhost:3000
4. Enquiries: http://localhost:3000/admin

No `npm install` is needed. Open the site through the server, not by double-clicking index.html.

## Add contact details
Edit `CONTACT` in `public/index.html`.

## Put it online
- Use a Node.js host. Start command: `node server.js`. Set ADMIN_PASSWORD in the host's settings and use HTTPS.
- Enquiries are saved in `data/enquiries.json`. Many free hosts erase files on restart, so attach a persistent disk and set DATA_DIR to its folder.
- Behind a host's proxy, visitors can share one IP address, so the spam limit applies to all of them together.
