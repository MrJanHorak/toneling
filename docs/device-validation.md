# Device and beginner playtest

Record the app commit, date, browser version, device, input and output for each session. Use a separate browser profile or local origin for tests that would change a player's progress.

## Release checks for the key wheel

1. From Key Wheel, tap neighboring major and minor keys rapidly. Try holding an arrow key, then release it. The last preview should end within 1.2 seconds, with no lingering chord.
2. Play a complete tune, compare several keys and start the tune again while a chord sounds. Stop midway. Repeat with Chords first off. Check that no previous pitch returns.
3. Switch to Community during a chord and use Back. Confirm that audio stops, only one screen is visible and the next preview plays normally. Repeat in Stem Unmask with the band playing. A preview should leave the band running.
4. On a real phone, repeat with speakers and headphones, then switch apps or lock the device during a preview. Check playback after resuming.

## Results so far

| Environment | Checked | Result | Still to check |
| --- | --- | --- | --- |
| Windows, headless Chrome 159.0.8154.113, local production build, 2026-12-28 | Key Wheel, keyboard, touch emulation and navigation | Measured a nonzero Web Audio signal and zero tail peaks after 24 touch selections, 36 keyboard moves, full playback, 24 rapid clicks following an interrupted tune, and navigation away during a chord. Fixed duplicate route keys that left the old practice screen mounted. | Confirm perceived sound, Bluetooth latency and app interruption on real hardware. |
| Same browser, widths 320, 390 and 1280 CSS pixels | 19 routes, all creator modes at 320 px and guest persistence | One main screen per route with no horizontal page overflow. A favorite and collection survived reload. | Check physical mobile controls, actual accounts, cross-device saves and production hosting. |
| Windows desktop, Chrome, local development server | Audio unlock, learning-path overview, first lesson navigation and playback state | The path and first lesson opened; pressing play enabled the answer controls. This was an interface smoke test; audible output was not independently measured. | Complete rounds, verify progress after reload, test interruption, microphone, keyboard, and timing. Browser version and output device were not recorded. |
| Windows desktop, Chrome, isolated private session | Audio unlock, first lesson, answer feedback and score | A two-attempt contour round showed feedback and a 450/1,000 result, matching the lesson goal's scale. The session used a separate local server and private storage. Audible output and device latency were not independently measured. | Complete qualifying rounds, verify progress after reload, test interruption, microphone, keyboard, and timing. Browser version and output device were not recorded. |
| Windows desktop, Chrome 159.0.8154.113, private session, localhost; 2026-12-26 | USB microphone permission and tab hide | With one-time permission, the DGM20 USB microphone entered clap mode and Chrome showed its microphone-in-use indicator. Switching to another tab closed the input; on return the app offered tap mode again. | Actual clap detection, calibration, singing, denied permission and unplugging were not exercised. Output device and timing were not measured. |
| Windows desktop, Chrome 159.0.8154.113, private session, localhost; 2026-12-26 | Microphone denial and recovery | Denying access showed the blocked-permission explanation. After allowing the microphone in Chrome's site controls, retrying entered clap mode; switching it off returned to tap mode. | Actual clap detection, calibration, singing and unplugging were not exercised. |
| Windows desktop, Chrome 159.0.8154.113, device emulation; 2026-12-26 | Rhythm screen at 393 × 852 CSS pixels | The visible rhythm controls and tap pad fit the emulated viewport. This uses desktop Chromium, not iOS Safari or a physical touch screen. | Scroll through the full flow and test on actual devices, including audio timing and touch. |
| Desktop Firefox | Not tested | Pending | Full checklist below. |
| iPhone Safari | Not tested | Pending | Full checklist below, on a secure origin. |
| Android phone, user-reported playtest | Playback and clap-back | The player reported that the game sounded alright, though possibly a little quiet, and was able to clap back. | Measure loudness against other apps on multiple devices; test singing, calibration, backgrounding, touch timing and SoundFonts. The exact playback settings and outputs were not recorded. |

## Device checks

1. Note the device, OS and browser versions, input, output, connection type, app commit and whether the page uses HTTPS or localhost.
2. Unlock audio, start and stop a lesson, replay it, navigate away during playback, and switch tabs. Check that sound starts and stops cleanly and can resume after interruption.
3. Complete two qualifying rounds in the first lesson. Confirm the 1,000-point score matches the lesson goal, the next lesson is offered, and progress survives reload. Check that free-practice settings remain unchanged.
4. Tap a rhythm after calibrating. Compare the result using built-in output and wired or Bluetooth audio, and note any audible drift or repeated early/late offsets. Do not infer latency quality from a single round.
5. With the player's permission, test microphone denial, enabling, tab hiding, returning and disconnecting the device. Confirm the microphone closes when expected and that the UI recovers. Test clap calibration and singing in a quiet room.
6. Exercise keyboard navigation and the country-list map alternative; check touch target size, scrolling and readability at narrow widths. Test the SoundFont modes on HTTPS.

## Community release checks

On December 28, 2026 the local Firestore emulator passed the ownership, moderation, reporting, withdrawal, query limit, date cutoff and pagination checks. A follow-up emulator run covered a 20-item mixed creator library, access from another account, two pages each of 21 submissions and 21 reports, and a report on a withdrawn submission. Alias reservation, alias privacy, separate permission choices, source preservation and withdrawal checks also passed in the emulator. The guest preview server responded locally, but the browser could not reach it. The following end-to-end checks remain open.

| Session | Check | Expected result |
| --- | --- | --- |
| Guest on a narrow phone | Open Community, favorite a set, filter by skill, then switch to Recent and back. | Navigation stays usable. Favorites persist after reload. For you explains its ordering. Unplayed hides started sets and never blocks Recent. |
| Reactions | Open a live challenge as a guest, its creator and two other signed-in players. React on the card and change the choice from results. Refresh creator totals. | Guests see a sign-in link. Creators cannot vote on their own work. Counts reflect each account once. Voter names stay hidden. |
| Removing reactions | Remove a choice, withdraw and republish the challenge. Reopen a previously shared link and check a standalone classroom link. | Removal decrements the right count. The new publication starts empty. An old private choice never counts again automatically. Classroom links have no reaction controls. |
| Creator badges | Check an anonymous publication, a pending submission, a published remix and a separate daily-eligible listing. Refresh after withdrawal and sign out. | Only owned live publications count. Featured today matches the actual daily bonus. The guest view hides all creator progress. |
| Creator badge pagination | Check an account with over 20 submissions. Load more, then refresh and simulate an unavailable daily bonus. | Partial results are labeled. Refresh starts over. Bonus errors leave publication badges visible. |
| Weekly challenge | Share the weekly link with another player. Complete it on Sunday, replay and open the link on Monday. | Both players get the same rounds. The first completion earns one pin, the replay counts once in total and the old link remains playable. Community offers a new set. Daily Practice is unchanged. |
| Badge collection | Look at My badges as a guest and signed in. Restore a backup. Check the small screen layout and screen reader labels. | Earned states are readable without color. Each save keeps its own medals and pins. No previous rewards are announced as new. |
| Wardrobe | Play a first scored round, choose Dress Toneling, wear the headphones and reload. Switch to another account, then return. | Unlock appears once after play. The headphones follow the original save. Other players keep their own look. Classic restores the original artwork. |
| Wardrobe recovery | Restore an older backup with a completed challenge and a best streak of three. Choose the scarf and export a new backup. | Scarf and crown are available. The new backup restores the scarf selection. |
| Mascots and stamps | At 320 px and 200% zoom, open a 20-round challenge with a long title. Check partial progress, completion and a replay. | Play stays reachable. The count and stamp remain legible. The replay starts at zero and keeps the stamp. Decorative mascots are silent in a screen reader. |
| Following | Follow two public aliases. Open Following, load more and unfollow one. | Only the remaining creator appears. Reload and check account isolation after sign-out. |
| Collections | Add two sets, reorder, rename and play the first. Open the shared link in a fresh browser, then remove a set in the original. | Continue points to the next set. The recipient sees both sets, their own progress and a choice to save a copy. The original stays independent. |
| Backup compatibility | Restore an older backup, then export and restore one containing follows and collections. | Older files load with empty lists. New files retain aliases and collection order. |
| Guest with a shared link | Finish a set, replay one round, reload, finish again and share. | Replay resumes. The shared result uses the first score and the best keeps the higher total. |
| Player with sound | Try each variation in the [creator table](../README.md#build-a-challenge). Check How to play with the keyboard. | Each title matches the task. Keep the Beat has four count-in clicks and eight silent beats. Both listening quizzes wait for full playback. |
| Daily player | Miss two key guesses and two map pins. Compare melody retries to free practice. | Warmth appears after two misses. Daily melody feedback omits direction. Bonus play leaves daily totals and streak alone. |
| Creator in a test project | Save privately, copy a link, submit with bonus permission off, then withdraw while pending. | The link works as a guest. The gallery stays empty for this item. The private copy remains. |
| Independent reviewer | Review a resubmission, approve it, then handle a signed-in player's report. | The public item omits account identity. A reviewer cannot approve their own submission. A withdrawn listing disappears on refresh. Copied links still open. |
| Creator with more than 20 saved sets | Load older challenges, submit one and ask a different reviewer to approve it. Use Refresh sharing status. | Private changes to Pending review and then Published. Bonus permission stays visible. Withdrawal leaves the saved copy intact. |
| Reviewer with more than 20 submissions and reports | Load older entries in each queue. Dismiss one report and remove a different listing. | Dismissal preserves its listing. Removal clears the submission, listing and report while keeping the private save. |
| Guest and signed-in test account | Download progress, play a round, preview a restore and cancel. Restore in the intended scope. Repeat with a malformed file. | Cancel and invalid input preserve scores. Replacement keeps device calibration. Guest and account progress stay separate. Check account sync on a second device. |
| Rhythm creator on phone and keyboard | Add a second measure, tap a pattern, cancel and repeat with Use pattern. Change beat eight in an odd-one-out set. | Cancel preserves the grid. Applied hits snap to sixteenths. Both previews play both measures. |
| Melody creator on phone and keyboard | Choose a minor key, add 16 notes, a dotted length and a rest. Stop playback, restart and open the shared link. | Staff labels and pitches match. The rest is audible without an extra answer slot. Check horizontal staff scrolling and wrapped answer buttons. |
| Creator and guest | Reserve a username, try the same name from another account, submit a named set and open the creator page as a guest. | Only approved work appears. The name is unique. Email and UID stay private. Portraits are hidden by default. |
| Public portrait | Publish a layered outfit, frame, title and earned badge. Change the private look, refresh the creator page as a guest, update it and then hide it. | Only explicit updates change the guest view. Hiding keeps the private look and listings. |
| Profile menus | At 320px, open each menu and compare the artwork with the labels. Try a locked frame. Use arrows and Escape, then pick a badge with Enter and reload. | Menus stay within the screen. Locked items and Escape leave the current choice intact. The badge and its artwork survive reload. |
| Profile | Change portrait color. Layer a hat, earwear, shades, neckwear and clip. Swap headphones for earmuffs, then remove the hat. Reload, sign out and switch users. | Only the changed layers update. The remaining pieces follow account progress. Older backups use gold. Backups never change the username. |
| Old saves | Load an untitled set, name a copy and submit it. | Sharing is blocked until named. The original link still plays. |
| Remix creator and reviewer | Enable remixes on an original, change the copy, save it, reload it and submit. Check the source before approval. | The original stays unchanged. The published remix leads back to the source. Withdrawing the source blocks approval of another pending copy. |
| Gallery with over 40 listings | Load older sets with a filter active. Approve another challenge and refresh. | Older matches appear without duplicates. The new listing cannot displace the day's bonus. |

Use a fresh loopback emulator for the automated rules check. With the Firebase CLI and Java installed, run the following from the project root.

```sh
firebase emulators:exec --only firestore --project demo-toneling "node scripts/test-firestore-rules.mjs"
```

Deliberately rejected writes can log permission errors. Check the final success message and exit status. Never run this script against a live project.

## Beginner playtest

Initial feedback: one child played the game and appeared to enjoy it. This is encouraging but does not yet validate the instructions, progression or completion threshold.

Ask a few players with different musical backgrounds to attempt the first three lessons without coaching. Observe whether they can identify the next action, understand the beat and tonal-home explanations, use replay, interpret feedback, and find the next lesson. Record how many attempts and minutes each lesson takes and whether players understand that successful rounds need not be consecutive. Ask what felt confusing before explaining the interface.

The 700-point, two-round completion rule is a starting hypothesis, not a validated measure of mastery. Keep it stable until observations across devices and players justify a change; investigate calibration before treating a low rhythm score as lack of skill.
