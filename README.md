# OpenSeat | Adaptive Event Management

OpenSeat helps multi-room event teams build a programme and keep it workable as the day changes. The producer manages the rooms and speakers, service providers coordinate coverage, and attendees keep a private itinerary. When a room closes, the team can publish a feasible move and the people affected can see exactly what changed.

**[Watch the 2:59 demo](https://www.youtube.com/watch?v=oTb4amfzIdE) · [Open the live app](https://openseat-forum-2026.web.app) · [Try the judge walkthrough](docs/JUDGING.md) · [Read the Devpost entry](https://devpost.com/software/openseat-d80b1z)**

[![OpenSeat adaptive event management film cover](delivery/OpenSeat-Adaptive-Event-Management-cover.jpg)](https://www.youtube.com/watch?v=oTb4amfzIdE)

## Who OpenSeat is for

The intended customer is the producer of a single-day conference or workshop with several rooms, shared equipment and access commitments. A room closure affects the speaker, the service provider and everyone planning to attend. OpenSeat lets the producer check those commitments together before announcing a replacement.

| Role | What they use OpenSeat for |
| --- | --- |
| Event producer | Create a private event, build the programme, invite the team, review requests and publish a validated room or time change. |
| Venue or AV service provider | Report a disruption and propose coverage for an assigned service, such as a projection cart. The organizer reviews the proposed hours. |
| Attendee | Join by invitation, review the programme, save a personal itinerary and choose which accommodation request to share. |

## What OpenSeat does

In the film, *Designing walkable streets* moves from Atlas Hall to River Studio. The organizer keeps the projection cart booked for 11:30. In a separate account, the attendee sees the previous room, the new room and the confirmed step-free access on the same ticket. [English transcript](delivery/OpenSeat-Adaptive-Event-Management-script.md) · [Timed captions](delivery/OpenSeat-Adaptive-Event-Management.en.srt)

![City Design Forum organizer-to-attendee handoff](docs/screenshots/organizer-attendee-handoff.gif)

## What we built during the hackathon

We built the event workspace, account and invitation flows, provider coverage review, private itinerary planner and room-change workflow. Two Firebase AI Logic calls serve different audiences. An attendee can interpret a private note on device, and an organizer can review a cloud interpretation of a shared venue notice. The scheduling engine checks what the team can deliver before a change is published. Clearframe’s Firebase setup and device-testing approach informed this work. [Implementation and prior-work disclosures](THIRD_PARTY.md)

## Run your own event

1. Choose **Create an account**, register with your email and password, then choose **Create an event**. Enter the organization, event date and venue. A new event starts with an empty programme and private membership.
2. In **Venue & team**, add a room with its real capacity and facilities, add a speaker with their available hours, then add a session. Share the invitation code with an attendee. Public discovery is an explicit owner setting.
3. The attendee chooses **Join with a code**, signs in or registers, sets a display name and opens the shared programme. They can plan privately, save sessions and share a specific accommodation request. Updates arrive through Firestore. **My events** reopens the workspace after sign-out and sign-in.
4. In **Operations**, confirm a request, review an operational message or assign a provider. When a room closes, compare the feasible alternatives and publish the move. An affected attendee’s ticket shows the new details, previous room when known, and available accommodations.

## Try the judge workspace

- Choose **Explore sample event** for an isolated, editable copy of Assembly Forum. It contains eight fictional sessions, four rooms, five speakers and a captioning service. Use **Venue & team → Open participant pass** to enter the same event through a separate attendee identity.
- A guest can choose **My events → Create a permanent account** to attach an email and password to the same Firebase identity and keep their existing workspaces.
- Open **Private preferences** to interpret a note locally or enter your preferences manually. Review the proposed fields and save. **My itinerary** evaluates confirmed facilities, topic fit, available hours and transition time.
- Under **Operations**, organizers can review requests, interpret venue messages with cloud Gemini, compare feasible moves and publish. Providers can submit updates and propose coverage for their assigned services.

Keep the organizer and participant passes open side by side to see one action propagate to the other account. Assembly Forum is fictional. Every visitor gets an editable copy with its own memberships and event data. [Guided walkthrough](docs/JUDGING.md)

## Architecture and data flow

![On-device and cloud inference from input to human review and publication](docs/screenshots/hybrid-ai-data-flow.png)

| Product decision | Implementation and evidence |
| --- | --- |
| Keep attendee notes private | A network-blocked frame calls Firebase AI Logic with `ONLY_ON_DEVICE`. An editable form works without a local model. [Device code](src/device.js) · [Recorded real runs](docs/ai-evidence.json) |
| Interpret a shared venue update | The organizer reviews the shared context before a separate `ONLY_IN_CLOUD` call. Proposed windows include a source quote for human review. [Cloud code](src/intelligence.js) · [New-account cloud qualification](docs/ordinary-cloud-evidence.json) |
| Check a feasible move | The scheduling engine checks occupancy, speaker and service hours, capacity, explicit closures and confirmed requests. The personal planner uses weighted interval scheduling. [Engine](src/domain.js) · [Tests](tests/domain.test.js) |
| Publish across accounts | Firebase Auth identifies members. Firestore rules enforce role permissions, facility evidence on confirmation and atomic service acceptance. Transactions handle concurrent edits. [Rules](firestore.rules) · [Transactions](src/backend.js) · [Browser journeys](tests/browser) |

[Architecture and trust boundaries](docs/ARCHITECTURE.md) · [Submission story](docs/SUBMISSION.md)

## Verification

The November 30 release passed nine domain tests, nine Firestore rules tests and nine Chrome journeys. The journeys covered local emulators and the public deployment, including registration, cross-account updates, concurrent edits and cached offline use. Separate hosted checks exercised on-device inference with the network disconnected and cloud inference from a new organizer account. [Results, qualifications and reproduction](docs/VERIFICATION.md) · [CI workflow](.github/workflows/verify.yml)

The City Design Forum scenes use the production build with three accounts on Firebase emulators. The film labels the hosted AI recordings and the hosted Assembly Forum judge workspace. All event records shown were created for demonstration.

## Next milestone

The proposed pilot is one multi-room event with a producer and their venue team. We want to measure how long it takes to get from a closure notice to a published move, how many confirmed commitments the move preserves, and whether affected attendees can follow the revised plan. These are questions for the pilot. The release tests above cover the software workflows.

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
