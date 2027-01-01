# Toneling roadmap

The next release should let a player discover a challenge, improve a score and share an original variation. Keep guest play, existing links and the five-round daily compatible.

## Implemented locally

- The creator supports two measures of 4/4, tap input, 4–16 notes, all 24 major and natural minor keys, dotted durations and rests between notes.

- Daily Practice delays key and map warmth hints. Melody retries mark errors without giving pitch direction. Free practice keeps the teaching aids.
- Shared challenges retain a first result, a separate replay and a personal best while in Recent. Players can favorite links.
- Community offers studio sets, paginated approved listings, filters, weekly prompts, skill recommendations and a daily bonus outside streak scoring. New approvals enter a future bonus pool.
- Publishing requires a saved challenge, explicit submission and independent review. Players can report listings. Creators can withdraw them. Public listings omit account identity.
- Create includes Missing Note, Musical Memory, Keep the Beat, Chord Detective and Find the Mistake. Each has its own in-game instructions.
- New listings require a title and a permanent username from Account. Portraits stay private unless a player publishes a snapshot on their creator page. Remixing requires explicit permission. Reviewed copies retain the source listing ID.
- Saved challenges show private, pending and published states. Creator libraries and both moderator queues load in pages of 20.
- Guest and account backups support preview and explicit replacement, including unsaved-progress downloads. Restore keeps device calibration separate.

## Community discovery

- Implemented private follows, paginated creator discovery, daily practice suggestions, an Unplayed filter and ordered collections with shareable copies. Older backups open with empty follows and collections.

## Mascot customization

- Free day-one **Appearance** controls let players choose note shape (eighth, quarter, sixteenth, half), stem and flag direction (up or down), dotted note toggle, 12 hairstyles, 10 hair colors, 8 body/flag colors, 6 eye colors, cheeks, 5 face details and 4 resting smiles.
- Thirty optional accessories across five layers (earwear, hats & crowns, eyewear, neckwear, clips) unlock via saved skill scores, lesson progress, best streaks, weekly challenges and Tune Atlas rounds, alongside subtle streak flair at 3+, 7+ and 14+ days.
- The wardrobe uses compact illustrated dropdowns with grayed-out locked items, progress hints and a collapsible unlock guide. It works for guests and signed-in players. `firestore.rules` allows all 30 accessories in public portraits.

## Weekly events and achievements

- Players can share a three-round studio set, collect six rotating weekly pins and earn six achievement medals. The event uses local Monday-to-Sunday dates. Creator prompts follow the same themes. Player submissions still go through the existing review and consent process.

## Creator recognition

- Four private creator badges reflect live approvals, published remixes and the current daily bonus. The creator page checks owned submissions in pages of 20 against approved listing IDs and playable codes. There is no historical record of past daily selections.

## Player reactions

- Signed-in players can leave one positive reaction per published listing. Creators can check totals on demand. Verify the updated rules before enabling the new client. Include stale per-player selections in future account cleanup work.

## Release readiness pass

- Capped wheel previews at 1.2 seconds on the audio clock and fixed route cleanup. Run the production [browser check](README.md#browser-release-check) after audio, navigation or layout changes.
- Reduced the initial JavaScript entry from about 1,336 kB to 595 kB by loading Firestore, the map and secondary screens on demand. The entry still exceeds the 500 kB build warning. Check cold loads on slower devices and include deferred files in deployment.
- A gallery with fewer than 40 published items now computes its bonus from the first query. A full first page with recent submissions can still require a second query of up to 40 earlier listings. Verify usage under representative traffic before launch.

## Before wider release

1. Run the [release checklist](docs/device-validation.md) on real devices and in a test Firebase project. Check audio, keyboard navigation, first-result sharing, review, withdrawal and sign-out. The emulator covers rules only.
2. Deploy the updated Firestore rules (including `validOutfit` for all 30 wardrobe accessories) before the client. Verify mixed status reads in a test project, then limit submission volume and design feedback for declined submissions.
3. Validate recovery across devices, measure real-device loading times and version question generation for long-lived classroom links.

## Later milestones

- Design an alias change and release process that prevents impersonation.
- Pilot private classrooms, assignments and reports after defining student permissions, retention and account deletion. Keep public rankings off until scores can be verified.
