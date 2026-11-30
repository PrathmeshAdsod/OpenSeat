# OpenSeat

**Tagline**  
A private event companion that checks whether the next room, time and service plan will still work for each attendee.

**Platform**  
Web / Chrome. [Watch the public demonstration](https://www.youtube.com/watch?v=61-5qOKczUE) � [Try the app](https://openseat-forum-2026.web.app) · [Source](https://github.com/PrathmeshAdsod/OpenSeat) · [Judge access](JUDGING.md)

## Inspiration

Imagine a robotics lab for sixty people. Its room closes an hour before the session. The organizer can send everyone a new room number. But can the speaker make the slot? Will the captions be there? Can an attendee who needs extra time get there from the previous session?

OpenSeat connects the people making that decision with the people living through it. An attendee can plan privately and ask for one specific accommodation. The operations team can see what it has promised, check the alternatives and publish a move.

## What it does

An organizer creates an event and invites attendees, venue staff and service providers. Attendees describe what they need, review the interpretation locally, and save a personal itinerary. A request shares the selected facility and session with the event team. A provider can propose revised service hours. Organizers review commitments and operational messages, compare feasible schedules, and publish a confirmed change. The attendee’s browser checks its own plan again.

## Why hybrid AI

A personal note may contain details an attendee would never put on a registration form. Firebase AI Logic runs a structured Gemini Nano interpretation in a network-blocked browser frame using `ONLY_ON_DEVICE`. Attendees can correct every field. A manual form covers devices without the model.

A venue message has a different audience. The organizer can inspect the shared records and ask cloud Gemini, through `ONLY_IN_CLOUD`, to identify affected facilities, missing confirmations and explicit closure windows. An exact source quote accompanies each proposed restriction. The organizer selects which ones to apply. The scheduling engine evaluates the resulting room, equipment, speaker, capacity and accommodation constraints.

## What we built during the hackathon

We built the web application, account and event onboarding, permissioned service-provider workflows, local preference interpreter, cloud operational interpreter, weighted itinerary planner, conflict and resolution engine, Firebase deployment, isolated judge workspaces and original filmed scenario. The project started from an empty workspace. Clearframe informed the Firebase setup and device qualification approach. Details of prior work and third-party components appear in the notices. [Component disclosures](../THIRD_PARTY.md)

## What we learned

A valid JSON response can still describe the wrong attendee. In an early device run the model selected facilities the note never mentioned. We added evidence checks before showing the draft and tested again, including with the network disconnected. Another test caught a portable captioning desk following a session into a room that already supplied captions. Letting the scheduler release the redundant booking recovered a feasible move. [Verification](VERIFICATION.md)

## Built with

Firebase AI Logic, Gemini Nano, cloud Gemini, Firebase Authentication, Firestore, Firebase App Check with reCAPTCHA Enterprise, Firebase Hosting, React, Vite, Zod and Playwright.

## Demonstration assets

The narrated film follows a fictional event using real hosted interactions. The English script and chapter order are in the [film storyboard](../scripts/film/story.json). The [English captions](../delivery/OpenSeat-English.srt) and [cover](../delivery/OpenSeat-cover.jpg) accompany the master.

| Gallery image | Caption |
| --- | --- |
| [Programme](screenshots/programme.png) | An attendee browses the sample event’s published sessions and confirmed facilities. |
| [Private interpretation](screenshots/private-review.png) | Firebase AI Logic returns an on-device draft for the attendee to review. |
| [Cloud interpretation](screenshots/cloud-review.png) | The organizer checks cloud Gemini’s source-grounded availability window. |
| [Resolution comparison](screenshots/resolution.png) | The scheduler compares feasible moves before the organizer publishes. |

The commercial hypothesis is organizer-paid access for professional event teams, with free attendee participation. The sample conference is fictional. Customer acquisition, retention and willingness to pay remain open questions.

