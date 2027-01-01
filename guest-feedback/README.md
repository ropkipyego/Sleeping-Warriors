# Sleeping Warrior Camp — Guest Feedback

A responsive, mobile-first guest feedback form using the Sleeping Warrior Camp visual identity.

## Form coverage
The digital form follows the supplied **GUEST FEEDBACK FORM.docx**:
- Guest name (optional), company/organisation, date of visit, room number and visit type.
- Welcoming & courtesy ratings for every guest.
- Food & service ratings for restaurant and accommodation visits.
- Rooms & housekeeping ratings for accommodation visits.
- Conference services ratings for conference visits.
- Overall experience, expectations, recommendation, return visit and comments.

Each service area uses the source form's Excellent / Good / Fair / Poor scale. The conditional sections prevent guests from being asked to rate services they did not use.

## Architecture
- Static HTML, CSS and JavaScript.
- Vercel Serverless Function at `/api/feedback` (repository-root `api/feedback.js`).
- Resend transactional email to `info@sleepingwarriorcamp.com` and `patrick@sleepingwarriorcamp.com`.
- No database. Submissions are delivered to the two inboxes; there is no dashboard or searchable response archive.

## Vercel configuration
Keep the Vercel project **Root Directory** set to the repository root (not `guest-feedback`). The root `vercel.json` serves `guest-feedback` as the static output and the root `api/feedback.js` provides the serverless endpoint.

Configure these environment variables in the Vercel project for Production (and Preview if testing previews):
- `RESEND_API_KEY`: Resend API key (secret).
- `EMAIL_FROM`: sender identity on a domain verified in Resend, e.g. `Sleeping Warrior Camp Feedback <feedback@your-verified-domain.com>`.

Do not place the Resend API key in frontend code or commit it to GitHub. Redeploy after adding or changing environment variables.

## Final acceptance checks
1. Open the deployed public URL on desktop and mobile.
2. Submit a test for each visit type and confirm conditional sections and validation.
3. Confirm a test email reaches both recipient inboxes.
4. Test an invalid request and confirm it is rejected.
5. Generate the single shared QR code only after the public URL and email delivery are confirmed.

## Operational notes
- Guest name is optional; company, date and room are optional.
- Selecting Other requires a short visit-type description.
- Vercel Hobby is intended for personal, non-commercial use. Confirm a suitable plan before using this for the camp's ongoing business operations.
