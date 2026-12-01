# Viral Realtor site

Live at https://viralrealtor.ai and https://viralrealtor.ai/turn-your-views-into-deals, which both show the Lesson 9 event page. Cloudflare Pages project `viralrealtor-site` builds from the `main` branch of this repo, with no build step, and registrations are saved in the Workers KV namespace `viralrealtor-signups` (bound as `SIGNUPS`).

- `turn-your-views-into-deals/` is the event page for Friday's lesson, at `viralrealtor.ai/turn-your-views-into-deals`. Its photos and showreel are in `turn-your-views-into-deals/assets/`.
- `index.html` at the top level is a copy of the Lesson 9 event page, so `viralrealtor.ai` shows the same page as `/turn-your-views-into-deals`. Its photos and showreel are in `assets/`. The longer home page draft is in the git history (commit 1b6567a) if you want it back.
- `functions/api/` saves registrations (`/api/signup`) and lets you download them (`/api/signups`).

The WhatsApp community and Instagram channel links are already set in `const CONFIG` near the bottom of both `index.html` and `turn-your-views-into-deals/index.html`.

The share preview picture is set to `https://viralrealtor.ai/turn-your-views-into-deals/assets/og.jpg`.

## Deploy on Cloudflare Pages

Use a GitHub repo, the same way as aoarealestate.com, because Cloudflare only runs the registration functions when it builds from Git (or from Wrangler), not from a drag-and-drop upload.

1. Put the contents of this folder in a new GitHub repo, named `viralrealtor-site`.
2. In Cloudflare, go to Workers & Pages, create a Pages project, and connect it to that repo. Leave the build command empty and set the output directory to `/`.
3. Go to Storage & Databases, then KV, and create a namespace called `viralrealtor-signups`.
4. In the Pages project, open Settings, then Bindings, and add a KV binding named `SIGNUPS` that points to `viralrealtor-signups`.
5. In Settings, then Variables and Secrets, add a secret named `ADMIN_KEY` with a long password you'll remember.
6. Redeploy, so the binding and the secret take effect.
7. In Custom domains, add the domain you bought on Cloudflare.

## Seeing your registrations

Open `https://viralrealtor.ai/api/signups?key=YOUR_ADMIN_KEY` to download every registration as a CSV file you can open in Google Sheets or Excel.

## Optional: send registrations straight to a Google Sheet

1. Make a Google Sheet with a tab called `Signups`.
2. In the sheet, open Extensions, then Apps Script, and paste this in:

```js
function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  SpreadsheetApp.getActive().getSheetByName('Signups')
    .appendRow([d.at, d.name, d.phone, d.email, d.agency, d.instagram, d.event]);
  return ContentService.createTextOutput('ok');
}
```

3. Click Deploy, then New deployment, choose Web app, set access to Anyone, and copy the web app URL.
4. In the Cloudflare Pages project, add a variable named `SHEET_WEBHOOK_URL` with that URL, then redeploy.

Registrations still save to KV as a backup when the sheet is connected.

## Charging for seats with Stripe (off by default)

Charging is currently on for Lesson 9 on Friday, 4 December 2026, at S$20 per seat, using the Stripe Payment Link https://book.stripe.com/bJe3cxd2Kegu0K290T4gg00. Empty `stripePaymentLink` again to make registration free.

Seats are free while `stripePaymentLink` in `const CONFIG` is empty, in both `index.html` and `turn-your-views-into-deals/index.html`.

To charge, create a Stripe Payment Link for the seat, and set its after-payment redirect to `https://viralrealtor.ai/?paid=1`. Then paste the link into `stripePaymentLink`, put the price people should see (for example `$20`) into `seatPrice`, and put the line shown under it into `costNote`. A Cost detail then appears in the registration section, the button still reads "Register now", the sign-up is saved with `payment` set to "awaiting payment", and the person goes to Stripe with their email filled in. Each sign-up's `ref` is sent to Stripe as the client reference ID, so you can match a payment in Stripe to a row in the sign-up export.

## Sign-up alerts and the sign-ups sheet

Every registration is also sent to a Google Apps Script web app named "Viral Realtor sign-ups" in theaaronoon@gmail.com's Apps Script projects. The script adds a row to the Google Sheet "Viral Realtor sign-ups" (https://docs.google.com/spreadsheets/d/10zr0NdvXrHozrVIb1ajcVwfUwJk9aNICnPhdeZCyryY/edit) and emails theaaronoon@gmail.com with the person's details and a WhatsApp link. The script's address is stored in the Cloudflare Pages variable `SHEET_WEBHOOK_URL`. This step runs after the registration is saved, so a problem with the sheet or the email never stops someone from registering.

To change the email or the sheet columns, edit the script in Apps Script, then use Deploy, Manage deployments, edit, New version, so the address stays the same.
