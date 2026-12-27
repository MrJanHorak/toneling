# Device and beginner playtest

Record the app commit, date, browser version, device, input and output for each session. Use a separate browser profile or local origin for tests that would change a player's progress.

## Results so far

| Environment | Checked | Result | Still to check |
| --- | --- | --- | --- |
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

## Beginner playtest

Initial feedback: one child played the game and appeared to enjoy it. This is encouraging but does not yet validate the instructions, progression or completion threshold.

Ask a few players with different musical backgrounds to attempt the first three lessons without coaching. Observe whether they can identify the next action, understand the beat and tonal-home explanations, use replay, interpret feedback, and find the next lesson. Record how many attempts and minutes each lesson takes and whether players understand that successful rounds need not be consecutive. Ask what felt confusing before explaining the interface.

The 700-point, two-round completion rule is a starting hypothesis, not a validated measure of mastery. Keep it stable until observations across devices and players justify a change; investigate calibration before treating a low rhythm score as lack of skill.
