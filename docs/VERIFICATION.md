# Verification

Tests ran on November 30, 2026. Hosted checks used [the public Firebase Hosting app](https://openseat-forum-2026.web.app). All conference data and notes in the checks were fictional.

| Surface | Observed result |
| --- | --- |
| Registration and access | Separate Chrome contexts registered two Firebase email accounts. An organizer created an empty event and configured a room, speaker and session. An attendee joined by code. |
| Requests | Confirmation failed while a room lacked captions. After the organizer added captions it succeeded. The attendee saw confirmation in another session, modified the request and withdrew it. |
| Collaboration | A participant promoted to provider sent an operational update visible to the organizer. Removal revoked access. In the isolated sample pass test an assigned provider proposed new hours and observed the organizer accept them. |
| Replanning | A room closure produced an actual scheduling conflict. The organizer published a validated move. A saved itinerary flagged the change. |
| Offline | A hosted event loaded, the network was disconnected, and Chrome reloaded its cached shell, programme and saved itinerary. The second local-inference case ran with the browser network disabled. |
| Accessible interaction | Chrome at a 390 px viewport reached the skip link, focused main content, opened registration, focused the email field and closed the modal with Escape. An automated axe scan of the landing page reported zero violations under the WCAG 2 A/AA and 2.1 AA tags tested. Other pages and assistive technologies require further assessment. |
| Dependencies | The audited npm dependency tree returned zero known advisories during this release. This is a point-in-time dependency check. |

The release passed six deterministic tests, seven Firestore authorization tests and five Chrome journeys. All five browser journeys ran against both the emulators and the hosted site. The account-return journey verified signed-out login and reopening a renamed event. Discovery listing and removal were additionally exercised in the local emulator. Firestore App Check enforcement and the cloud AI authenticated-request requirement were enabled. The Firebase browser key was restricted to the two Hosting origins and six required services.

## Real AI qualification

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
- `node scripts/qualify-ai.mjs` launches installed desktop Chrome with a dedicated profile. Set `OPENSEAT_CHROME` and `OPENSEAT_CHROME_PROFILE` for a different executable or prepared model profile. Follow Chrome’s model setup, close that profile before testing and allow the model to finish downloading. The harness writes observed results to ignored `.work/ai-evidence.json`. Hosted App Check remains enabled during these tests.

The normal Chrome automation profile also exercised the manual preference path. Local Chrome model availability depends on hardware, installation and download state. Model identity is based on the provisioned Chrome component. The Firebase runtime response exposes inference source.

