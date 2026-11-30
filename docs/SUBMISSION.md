# OpenSeat | Adaptive Event Management

Build the programme, coordinate service providers and give attendees a private plan that updates when the venue changes.

[Watch the three-minute demo](https://www.youtube.com/watch?v=oTb4amfzIdE) · [Open the live app](https://openseat-forum-2026.web.app) · [Inspect the source](https://github.com/PrathmeshAdsod/OpenSeat)

## An event schedule can change faster than the team can coordinate

At 11:30, forty people are due in Atlas Hall for a design workshop. Then the venue announces an electrical inspection. The producer can change the room on the programme in a minute. The harder questions belong to different people. Can the speaker keep the slot? Is the projection cart available? Can an attendee still reach the workshop and use the entrance they were promised?

## What OpenSeat does

OpenSeat gives those people one shared programme. An organizer builds it from rooms, speakers, services and sessions. Providers agree to coverage. Attendees save a personal itinerary and can ask the team for a specific accommodation. When the venue changes, the organizer compares feasible moves and publishes one. Each attendee’s browser then checks how the change affects their own day.

![City Design Forum programme with three sessions, workshop times and room assignments](https://raw.githubusercontent.com/PrathmeshAdsod/OpenSeat/main/docs/screenshots/city-design-programme.jpg)

## Who OpenSeat is for

- **The event producer** is the intended customer. A producer running a multi-room conference or workshop day needs to know which moves the team can deliver.
- **The venue or AV provider** knows where a portable service can be and for how long. They can propose hours for an assigned service. An organizer accepts them before the scheduler relies on them.
- **The attendee** needs a workable day. They can keep their interests, access preferences and transition time on their device, and choose which request to share with the team.

## Inside City Design Forum, one event through three accounts

The film follows an organizer creating a private event, a technician extending projection-cart coverage and an attendee saving *Designing walkable streets*. Atlas Hall closes. River Studio fits forty people at the original time. After the organizer publishes, the attendee’s open itinerary shows **River Studio, previously Atlas Hall**, alongside the 11:30 start and confirmed step-free access.

City Design Forum is a fictional event entered through three accounts in the production build using Firebase emulators. The film identifies the separate hosted recordings of the two AI calls and the editable Assembly Forum judge workspace.

![Recorded handoff from the organizer publishing a room change to the attendee seeing River Studio](https://raw.githubusercontent.com/PrathmeshAdsod/OpenSeat/main/docs/screenshots/organizer-attendee-handoff.gif)

## Why OpenSeat uses both on-device and cloud AI

A private attendee note and a shared venue notice have different audiences. On compatible desktop Chrome devices, Firebase AI Logic interprets the private note on device. The attendee reviews the draft before saving and can also enter every preference manually. For a venue notice, the organizer previews the shared context sent to cloud Gemini. A proposed restriction includes the exact source words so the organizer can check the room and hours before accepting it.

![The two Firebase AI Logic routes and the organizer's publishing decision](https://raw.githubusercontent.com/PrathmeshAdsod/OpenSeat/main/docs/screenshots/hybrid-ai-data-flow.png)

## How OpenSeat decides whether a move works

The scheduler checks room capacity and occupancy, speaker hours, equipment bookings, closures and confirmed access requests. The organizer can inspect rejected alternatives. A Firestore transaction checks the latest programme revision before publishing the change. The attendee’s browser reassesses the saved day locally, including time between sessions. [Architecture and code](https://github.com/PrathmeshAdsod/OpenSeat/blob/main/docs/ARCHITECTURE.md)

## What we tested and what we learned

Two organizers adding different records at the same time exposed a lost-update risk. Independent additions now use the latest revision, and an editor sees an explicit conflict when someone else has changed the same room. The release passed nine scheduling and domain tests, nine Firestore rules tests and nine Chrome journeys. The browser journeys ran against emulators and the hosted app. In separate live AI checks, two private notes returned an on-device result, including one offline. A new organizer account also reviewed and saved a cloud-extracted closure. [Test results and reproduction steps](https://github.com/PrathmeshAdsod/OpenSeat/blob/main/docs/VERIFICATION.md)

## What comes next for OpenSeat

The next milestone is a pilot with a producer at a single-day, multi-room event. We want to measure the time from a venue notice to a published move, count confirmed commitments that survive a change, and ask affected attendees whether the revised plan worked. Those results would guide the next investment in provider coordination and accessible planning.

## Try OpenSeat as an organizer or attendee

Choose **Create an account** to build a private event from scratch, or **Sign in** to return to yours. To evaluate an existing programme, choose **Explore sample event**, then **Venue & team → Open participant pass**. Keep the two tabs side by side, publish a move and watch the attendee’s itinerary update. Each sample is an isolated, editable event with real permissions and persistence. [Launch OpenSeat](https://openseat-forum-2026.web.app) · [Step-by-step judge walkthrough](https://github.com/PrathmeshAdsod/OpenSeat/blob/main/docs/JUDGING.md)
