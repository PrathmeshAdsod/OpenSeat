# Verification

Tests ran on November 30, 2026. Hosted checks used [the public Firebase Hosting app](https://openseat-forum-2026.web.app). All conference data and notes in the checks were fictional.

| Surface | Observed result |
| --- | --- |
| Registration and access | Separate Chrome contexts registered two Firebase email accounts. An organizer created an empty event and configured a room, speaker and session. An attendee joined by code. |
| Requests | Confirmation failed while a room lacked captions. After the organizer added captions it succeeded. The attendee saw confirmation in another session, modified the request and withdrew it. |
| Collaboration | A participant promoted to provider sent an operational update visible to the organizer. Removal revoked access. In the isolated sample pass test an assigned provider proposed new hours and observed the organizer accept them. |
| Replanning | A room closure produced an actual scheduling conflict. The organizer published a validated move. A saved itinerary flagged the change. |
| Offline | A hosted event loaded, the network was disconnected, and Chrome reloaded its cached shell, programme and saved itinerary. The second local-inference case ran with the browser network disabled. |
| Accessible interaction | The skip link focused the main region, registration focused the email field and Escape closed the dialog. Chrome checked the event sections at 390 px, the itinerary and private form at 320 px, and operations at 834 px. Automated axe checks reported zero violations on the landing page, itinerary, preference dialog and operations view under the tested WCAG 2 A/AA and 2.1 AA tags. |
| Everyday onboarding | A visitor registered from an invitation, received validation on an invalid code and returned to an empty account. A guest attached email credentials to the existing identity, signed out and regained their original workspace after signing in. |
| Concurrent organizers | Two tabs opened forms against the same event revision. Both independent record insertions succeeded. Two subsequent edits to the same room resulted in one committed edit and a visible stale-version error for the second editor. |
| Dependencies | The audited npm dependency tree returned zero known advisories during this release. This is a point-in-time dependency check. |

The redesigned release passed **nine deterministic tests, nine Firestore security-rule tests and nine Chrome journeys**. The browser journeys ran against both local emulators and the public Firebase deployment. Discovery listing and removal were additionally exercised in the local emulator. Firestore App Check enforcement and the cloud AI authenticated-request requirement were enabled. The Firebase browser key was restricted to the two Hosting origins and six required services. [Design comparison](../design-qa.md)

A hosted test initially caught a room being saved just before another tab submitted a new speaker. Independent additions now validate against the latest programme inside the transaction. The regression test also verifies that a conflicting edit to an existing room is rejected. Other regression cases include a ninth available captioning provider, a closure boundary between quarter-hour slots, a double-booked portable service, and a database confirmation with insufficient facility evidence.

## Real AI qualification

A second cloud run began with a new email account and a private, empty event. The test created a uniquely named room, typed a maintenance message, checked Gemini’s exact quote and 14:10–14:55 window, approved it and reloaded the workspace. The published window was still present in Venue & team. These were deliberate QA inputs entered through the ordinary product. [Observed result](ordinary-cloud-evidence.json) · [Reproducible browser qualification](../scripts/qualify-event-cloud.mjs)

The hosted operational message produced an SDK source of **IN_CLOUD** and a Tide Studio closure from 11:15 to 12:45 with a matching excerpt. The local path used a dedicated Chrome 158 profile configured for the Gemma 4 built-in AI component. Both private calls returned **ON_DEVICE**. During those calls the harness observed zero cloud generation requests. The offline result also rules out a successful network dependency for that run.

| Note | Confirmed after reviewing the returned draft |
| --- | --- |
| Captions, fifteen minutes, robotics | Live captions required, fifteen-minute transition and robotics interest |
| Step-free access, preferred quiet space, twenty minutes, design | Step-free access required, quiet space preferred, twenty-minute transition and design interest |

The initial ungrounded extraction over-selected facilities. The final implementation checks evidence in the note and keeps mandatory and flexible fields distinct. These two cases demonstrate the tested inputs. Broader language, negation, accessibility terminology and browser/device coverage remain areas for evaluation. [Recorded inputs and results](ai-evidence.json)

## Reproduction

- `npm test` runs deterministic scheduling, reassessment, references and preference-grounding tests.
- `npm run test:rules` starts a rules emulator. It checks private programme reads, role escalation, status transitions, withdrawal, provider assignments, request fields and the revision guard. Use a dedicated emulator project.
- `npm run test:e2e` runs the Chrome journeys on localhost. Set `OPENSEAT_URL` to test the hosted app. The suite creates fresh accounts and events. Set `OPENSEAT_CAPTURE=1` for gallery captures.
- `node scripts/qualify-event-cloud.mjs` creates a private event on the configured hosted origin and makes a real cloud request. It writes the observed result in `.work/ordinary-cloud-evidence.json`.
- `node scripts/qualify-ai.mjs` launches installed desktop Chrome with a dedicated profile. Set `OPENSEAT_CHROME` and `OPENSEAT_CHROME_PROFILE` for a different executable or prepared model profile. Follow Chrome’s model setup, close that profile before testing and allow the model to finish downloading. The harness writes observed results to ignored `.work/ai-evidence.json`. Hosted App Check remains enabled during these tests.

The normal Chrome automation profile also exercised the manual preference path. Local Chrome model availability depends on hardware, installation and download state. Model identity is based on the provisioned Chrome component. The Firebase runtime response exposes inference source.

