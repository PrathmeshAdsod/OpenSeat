# OpenSeat

OpenSeat helps event organizers keep accessibility commitments when a schedule changes. When a room closes, an organizer can find a move that fits the speaker, audience and promised services. Each attendee’s browser checks the revised programme against their own saved day.

**[Open OpenSeat](https://openseat-forum-2026.web.app) · [Try the judge walkthrough](docs/JUDGING.md) · [See verification](docs/VERIFICATION.md) · [View on Devpost](https://devpost.com/software/openseat-d80b1z)**

![OpenSeat event discovery](docs/screenshots/discovery.png)

## Run your own event

1. Choose **Create an account**, register with your email and password, then choose **Create an event**. Enter the organization, event date and venue. A new event starts with an empty programme and private membership.
2. In **Venue & team**, add a room with its real capacity and facilities, add a speaker with their available hours, then add a session. Share the invitation code with an attendee. Public discovery is an explicit owner setting.
3. The attendee chooses **Join with a code**, signs in or registers, sets a display name and opens the shared programme. They can plan privately, save sessions and share a specific accommodation request. Updates arrive through Firestore. **My events** reopens the workspace after sign-out and sign-in.
4. In **Operations**, confirm a request, review an operational message or assign a provider. When a room closes, compare the feasible alternatives and publish the move. An affected attendee’s ticket shows the new details, previous room when known, and available accommodations.

## Explore Assembly Forum

- Choose **Explore sample event** for an isolated, editable copy of Assembly Forum. It contains eight fictional sessions, four rooms, five speakers and a captioning service. Use **Venue & team → Open participant pass** to enter the same event through a separate attendee identity.
- A guest can choose **My events → Create a permanent account** to attach an email and password to the same Firebase identity and keep their existing workspaces.
- Open **Private preferences** to interpret a note locally or enter your preferences manually. Review the proposed fields and save. **My itinerary** evaluates confirmed facilities, topic fit, available hours and transition time.
- Under **Operations**, organizers can review requests, interpret venue messages with cloud Gemini, compare feasible moves and publish. Providers can submit updates and propose coverage for their assigned services.

### Follow one room change

W3C’s accessible-event guidance asks organizers to allow enough time to move between rooms and coordinate with captioners. Those commitments can change whether someone can attend the next session. [W3C accessibility guidance for events](https://www.w3.org/WAI/teach-advocate/accessible-presentations/)

In the hosted walkthrough, an attendee saved the robotics session and shared a caption request. The organizer confirmed it, reviewed a closure at Tide Studio and moved the session to North Gallery. The attendee’s open pass showed the new room, the previous room and the caption confirmation together. To see the handoff in your own copy, keep the organizer and participant passes open side by side. [Walkthrough](docs/JUDGING.md) · [Recorded verification](docs/VERIFICATION.md)

![Attendee pass for Robotics in public life at 11:30 in North Gallery, previously Tide Studio, with live captions confirmed](docs/screenshots/itinerary.png)

## How to inspect the implementation

| Product decision | Implementation and evidence |
| --- | --- |
| Keep attendee notes private | A network-blocked frame calls Firebase AI Logic with `ONLY_ON_DEVICE`. An editable form works without a local model. [Device code](src/device.js) · [Recorded real runs](docs/ai-evidence.json) |
| Interpret a shared venue update | The organizer reviews the shared context before a separate `ONLY_IN_CLOUD` call. Proposed windows include a source quote for human review. [Cloud code](src/intelligence.js) · [New-account cloud qualification](docs/ordinary-cloud-evidence.json) |
| Check a feasible move | The scheduling engine checks occupancy, speaker and service hours, capacity, explicit closures and confirmed requests. The personal planner uses weighted interval scheduling. [Engine](src/domain.js) · [Tests](tests/domain.test.js) |
| Publish across accounts | Firebase Auth identifies members. Firestore rules enforce role permissions, facility evidence on confirmation and atomic service acceptance. Transactions handle concurrent edits. [Rules](firestore.rules) · [Transactions](src/backend.js) · [Browser journeys](tests/browser) |

[Architecture and trust boundaries](docs/ARCHITECTURE.md) · [Original demonstration film](https://www.youtube.com/watch?v=61-5qOKczUE) · [Submission materials](docs/SUBMISSION.md)

## Run locally

Use Node.js 24, npm, Java 21 or later, and the Firebase CLI. The local hosts use Auth and Firestore emulators automatically. A production origin reads its Web SDK configuration from Firebase Hosting.

```powershell
npm ci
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

The rules command starts its own emulator. If it is already running on port 8380, run `node --test tests/rules.test.js` directly. Chrome journeys need Chrome installed, the local dev server on port 5178 and both emulators. Set `OPENSEAT_URL` to test an authorized hosted deployment. Hosted tests create real Firebase test accounts and private events, including temporary guest events. The GitHub workflow runs against local emulators and requires no Firebase credentials. Live inference is checked on a separate model-equipped device. [CI workflow](.github/workflows/verify.yml) · [Live inference qualification](docs/VERIFICATION.md)

To host your own instance:

1. Create a Firebase project and register a Web app. Create a default Firestore database. Use the selected project ID explicitly in every CLI command.
2. Run `firebase init ailogic --project YOUR_PROJECT` and select the Web app. Enable the Gemini Developer API through the Firebase AI Logic setup. Register a reCAPTCHA Enterprise score key for your two Firebase Hosting domains and link that site key to the Web app in App Check.
3. Copy `.env.example` to `.env.production.local` and set `VITE_APP_CHECK_SITE_KEY` to the public site key. Restrict the Firebase browser key to your hosting domains and required Firebase services. Keep the Gemini service key outside the browser. Review App Check enforcement for Firestore and Firebase AI Logic.
4. Run `npm run build` and `firebase deploy --only "auth,firestore:rules,hosting" --project YOUR_PROJECT`. Deployment enables email/password and anonymous sign-in. The hosting config sets the content security policy, framing policy and cache headers.
5. Open the deployed site in a fresh Chrome profile. Create an event, join from a separate account and exercise both AI paths before relying on the installation.

## Scope and licensing

Each workspace covers one event day in the venue’s local time. The shared programme has a 160-record limit per collection inside its versioned document and is subject to Firestore’s document-size limit. Local preference extraction supports English. Cached programmes and saved preferences are accessible to someone who controls the same unlocked browser profile. Sign out to clear that account’s OpenSeat device data.

OpenSeat’s source and original project materials use the [Apache 2.0 license](LICENSE). See [third-party notices](THIRD_PARTY.md).

