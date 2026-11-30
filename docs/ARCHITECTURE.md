# Architecture and privacy

## Private interpretation

The private note is ephemeral React state. The page passes it through a same-origin MessageChannel to a dedicated frame. That document’s CSP permits local scripts and forbids network connections. Its Firebase AI Logic model uses `ONLY_ON_DEVICE` with a single-turn JSON response constraint. The code verifies `inferenceSource`, checks types and bounds, and grounds facility suggestions against the note before showing the editable draft. A user must save the draft to persist the structured preferences in their account-and-event-specific browser storage. Manual entry works when Chrome’s model is unavailable. [Device runtime](../src/device.js) · [Grounding](../src/grounding.js) · [Firebase structured output](https://firebase.google.com/docs/ai-logic/hybrid/web/generate-structured-output)

## Selective sharing

An attendee can share an account reference, one session ID and one facility enum. Firestore rules reject extra fields in a request. Only the attendee and event organizers can read its contents. Organizers can change the status. Attendees can revise or withdraw requests. Provider accounts receive assigned service records and their own messages. A private note, interests, saved sessions and transition time have no destination in this write contract. Browser storage has the security properties of its browser profile. Signing out clears account-scoped cached event data. Revocation is checked online. Previously viewed material can remain on a disconnected device.

## Shared interpretation

Only the organizer’s explicit **Analyze in cloud** action initiates `ONLY_IN_CLOUD` inference. The message and visible projection of event records are the complete domain inputs. AI identifies conflicts, missing confirmations and candidate unavailable windows. A strict parser checks each proposed record ID, time interval and exact source quote. Organizers select the windows to commit. AI output has no database authority. The hosted AI endpoint requires Firebase Authentication. The default cloud model is Gemini 3.5 Flash-Lite. [Cloud runtime](../src/intelligence.js) · [Firebase inference source and modes](https://firebase.google.com/docs/ai-logic/hybrid/web/configuration-options)

## Scheduling and synchronization

Session checks cover audience size, overlapping room/speaker/service bookings, speaker hours, confirmed facilities, portable-service hours and explicit closures. A confirmed request adds a mandatory facility to its session. The resolution engine evaluates rooms and candidate times around the original slot and real schedule boundaries, including the last feasible start before a closure and the first start after reopening. At each candidate time it checks available portable services across the whole roster. It ranks valid moves by disruption and returns reasons for rejected alternatives. It considers one session move at a time. A published provider closure can reveal simultaneous conflicts for organizers to resolve individually.

The private itinerary uses weighted interval scheduling. Hard facilities and available hours filter sessions. Topic matches and flexible facilities contribute to the score. Transition time separates adjacent selections. A user can build a different itinerary manually. Saved signatures let the device flag changes when Firestore publishes a new revision.

Event creation commits the owner membership, private workspace index, organization and programme atomically. Programme transactions compare the editor’s baseline revision, reread current data and validate the candidate. An independent new record can be inserted into the latest revision after revalidation. Updating an existing record requires the revision its editor opened. Confirming an accommodation advances that revision and supplies a session position plus room or service evidence which Firestore verifies against the programme. An attendee withdrawing a request relaxes a constraint. Provider acceptance must publish the proposed hours for the assigned service in the same transaction. Rules reject an acceptance that only changes the proposal status. [Scheduling](../src/domain.js) · [Transactions](../src/backend.js) · [Permissions](../firestore.rules)

## Deployment boundaries

Firebase Auth identifies accounts. Event membership authorizes shared documents. Owners grant, change and revoke event roles. A high-entropy event code grants ordinary attendee membership. Discovery is opt-in for regular events. The hosted project uses reCAPTCHA Enterprise App Check, origin-restricted browser-key access, local fonts and a first-party service worker. The service worker caches the app shell and public runtime config. It does not cache Firebase requests or operations inboxes. The offline programme is saved separately for the signed-in account.

The organizer role is trusted to author programme data. Firestore enforces membership, programme revision order, valid session references when sharing, room or booked-service evidence when confirming, and atomic service acceptance. The full multi-session search, capacity, overlap, blackout and private itinerary checks run in the published application. A fully independent server-side scheduling validator would be needed in a deployment that treats its own authenticated organizers as adversarial publishers. AI interpretations are reviewable drafts. Models, mutation permissions and scheduling validity have distinct responsibilities.

## Market context

Cvent already offers attendee schedules, registration questions, captions and accessibility features. EventWell describes concrete venue needs such as quiet rooms. OpenSeat’s commercial hypothesis is that professional event teams will pay per event for private personalization connected to live room and service commitments. The fictional event and technical verification establish functionality. Buyer demand and willingness to pay remain unmeasured. [Cvent accessibility](https://www.cvent.com/en/event-marketing-management/accessibility) · [EventWell neuroinclusion guide](https://eventwell.org/wp-content/uploads/2023/03/An-Event-Professionals-Guide-to-Neuroinclusion.pdf)

