# 0009. Nap "alarm" is a local notification while in Expo Go

- Date: 2026-12-05
- Status: Accepted as part of the approved plan

## Decision
F-07 asks for an alarm that rings with the screen locked. A true lock-screen alarm on iOS needs AlarmKit through Sada's own native code, which Expo Go cannot load. While Sada runs in Expo Go, the nap ends with:
- the prototype's in-app beep if the screen is on, and
- a one-off local notification with the default sound (`sada://nap-capture`), which shows on the lock screen.

## Consequences
Silent mode or a Focus can mute the notification, there is no custom alarm sound, and it is not time-sensitive. The AlarmKit design stays in ARCHITECTURE.md §6 for the day the owner moves to a development build.
