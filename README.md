# OpenSeat

An organizer moves a robotics lab. An attendee who needs captions can immediately see whether the new room still works for them. OpenSeat connects those two decisions while keeping the attendee’s original note on their device.

**[Watch the 1:47 film](https://www.youtube.com/watch?v=61-5qOKczUE) � [Open the hosted application](https://openseat-forum-2026.web.app) · [Judge walkthrough](docs/JUDGING.md) · [Architecture and privacy](docs/ARCHITECTURE.md) · [Verification](docs/VERIFICATION.md) · [Submission materials](docs/SUBMISSION.md)**

![OpenSeat event discovery](docs/screenshots/discovery.png)

## Use it

- Choose **Explore sample event** for an isolated, editable copy of Assembly Forum. It contains eight fictional sessions, four rooms, five speakers and a captioning service. Use **Venue & team → Open participant pass** to enter the same event through a separate attendee identity.
- Choose **Get started** to create a persistent email account. Create an organization and event, or join an event using its invitation code. Owners can list ordinary events in discovery and manage team roles.
- Open **Private preferences** to interpret a note locally or enter your preferences manually. Review the proposed fields and save. **My itinerary** evaluates confirmed facilities, topic fit, available hours and transition time.
- Under **Operations**, organizers can review requests, interpret venue messages with cloud Gemini, compare feasible moves and publish. Providers can submit updates and propose coverage for their assigned services.

## Run locally

Use Node.js 24, npm, Java 21 or later, and the Firebase CLI. The local hosts use Auth and Firestore emulators automatically. A production origin reads its Web SDK configuration from Firebase Hosting.

```powershell
npm ci --legacy-peer-deps
npm install -g firebase-tools@15.19.0
firebase emulators:start --only "auth,firestore" --project demo-openseat
```

In another terminal, run `npm run dev -- --host 127.0.0.1 --port 5178` and open the displayed URL. Local enrollees and shared event data stay in the emulators. Cloud inference requires the registered, attested production app. Local AI also requires desktop Chrome and a compatible downloaded model.

## Test and deploy

```powershell
npm test
npm run test:rules
npm run test:e2e
npm run build
```

The rules command starts its own emulator. If it is already running on port 8380, run `node --test tests/rules.test.js` directly. Chrome journey tests expect the local dev server and both emulators. Set `OPENSEAT_URL` to test a dedicated hosted deployment. Each test creates its own event. See [live inference qualification](docs/VERIFICATION.md).

To host your own instance:

1. Create a Firebase project and register a Web app. Create a default Firestore database. Use the selected project ID explicitly in every CLI command.
2. Run `firebase init ailogic --project YOUR_PROJECT` and select the Web app. Enable the Gemini Developer API through the Firebase AI Logic setup. Register a reCAPTCHA Enterprise score key for your two Firebase Hosting domains and link that site key to the Web app in App Check.
3. Copy `.env.example` to `.env.production.local` and set `VITE_APP_CHECK_SITE_KEY` to the public site key. Restrict the Firebase browser key to your hosting domains and required Firebase services. Keep the Gemini service key outside the browser. Review App Check enforcement for Firestore and Firebase AI Logic.
4. Run `npm run build` and `firebase deploy --only "auth,firestore:rules,hosting" --project YOUR_PROJECT`. Deployment enables email/password and anonymous sign-in. The hosting config sets the content security policy, framing policy and cache headers.
5. Open the deployed site in a fresh Chrome profile. Create an event, join from a separate account and exercise both AI paths before relying on the installation.

## Scope and licensing

Each workspace covers one event day in the venue’s local time. The shared programme has a 160-record limit per collection inside its versioned document and is subject to Firestore’s document-size limit. Local preference extraction supports English. Cached programmes and saved preferences are accessible to someone who controls the same unlocked browser profile. Sign out to clear that account’s OpenSeat device data.

OpenSeat’s source and original project materials use the [Apache 2.0 license](LICENSE). See [third-party notices](THIRD_PARTY.md).

