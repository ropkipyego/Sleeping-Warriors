# Sleeping Warrior Camp — Guest Feedback

A lightweight, mobile-first feedback form using the verified Sleeping Warrior Camp editorial brand system.

## Architecture
- Static HTML, CSS and JavaScript.
- Vercel Serverless Function at `/api/feedback`.
- Resend transactional email to info@sleepingwarriorcamp.com and patrick@sleepingwarriorcamp.com.
- No database or persistent guest-response store. Each submission is emailed to both recipients.

## Environment variables
Configure these in the Vercel project:
- `RESEND_API_KEY`: Resend API key (sensitive).
- `EMAIL_FROM`: sender identity on a domain verified in Resend, e.g. `Sleeping Warrior Camp Feedback <feedback@your-verified-domain.com>`.

Do not put the Resend API key in frontend JavaScript or commit it to GitHub.

## Deploy
Set Vercel project Root Directory to `guest-feedback`, Framework Preset to Other, and deploy. The API function is in `api/feedback.js`.

## Notes
- Form questions are grouped by accommodation, restaurant and conference visit type.
- Name and company are optional; service ratings and overall questions are required.
- The final public URL can be used to generate one shared QR code.
- Since no database is used, historical responses are available only in the recipients' email inboxes. Set up an agreed mailbox retention/backup process.
- Vercel Hobby plan terms are for personal, non-commercial use; confirm an appropriate plan before business production use.
