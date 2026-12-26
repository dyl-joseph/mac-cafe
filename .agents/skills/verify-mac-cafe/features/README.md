# Mac Café verification map

Run the [doctor](../SKILL.md#doctor) in a clean checkout with the locked dependencies and Chromium installed. Each command below uses fresh browser state. Keep the run directory and identify each tested entry point. A missing prerequisite is a failed or untested journey.

| User task | Primary command | Proof |
| --- | --- | --- |
| [Open the room and recover](startup.md) | `npm run verify` | Playable image, movement after restore and no page errors |
| [Look around and reset](camera.md) | `npm run test:ui` | Even turns, a stable resting image and a return to the opening view |
| [Walk, jump and explore](movement.md) | `npm run verify` | Touch movement, landings and collision checks |
| [Choose display quality](display.md) | `npm run verify` | Persistent settings, actual pixels and stable detail |
| [Sound, fullscreen and overlay](controls.md) | `npm run test:ui` | Keyboard and toolbar state, focus and input routing |
| [Check public and development routes](rooms.md) | `npm run test:ui` and `npm run dorm -- --check` | Public links stay in the café. The development tour supports turning and returning. |
| [Take photos and revisit seats](photos.md) | `npm run verify -- visits` | Real JPEGs, restored edits and seat links |
| [Browse the yearbooks](yearbooks.md) | `npm run verify -- visits` and `npm run verify -- shelf` | Reader navigation, correct scan requests and bookmarks |

Use `npm run test:bombadil` alongside these journeys. Check the generated actions before claiming coverage. A test that clicks one button does not establish that the corresponding shortcut worked.
