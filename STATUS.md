# Status — Kids Typing + Spelling Game

## Current milestone
MVP Build

## What's done
- Repo + GitHub Project board created
- Target age (4-5) and core loop defined (ADR-0002)
- MVP prototype built (index.html, style.css, game.js)
- QA verification complete (all 8 test cases pass)
- Word list expanded (30 words: family names + zoo animals + simple words)
- UI redesigned: pink/purple theme with rainbow accents
- Added GO! button (no more "Press Enter" confusion)
- Added next-letter voice hints (speaks "Next letter is X" after each correct keystroke)

## In progress
- User testing with daughter

## Risks / unknowns
- Device target (desktop keyboard vs tablet)
- Audio: TTS quality varies by browser (Chrome recommended)

## Known bugs (low priority, edge cases)
- Double-init race: if voiceschanged fires near 1s timeout, game may reshuffle unexpectedly
- Input during celebration: can submit during 2.5s celebration causing odd state
- Empty submit: pressing Enter with no input shows "Try again!" (minor confusion)

## UX updates applied
- Added big pink GO! button (no reading required)
- Animated rainbow border around game card
- Rainbow title text animation
- Pink/purple color scheme throughout

## Decisions made
- ADR-0001: Browser-only, no accounts, local storage
- ADR-0002: Target age 4-5, hear-see-type core loop

## Next 3 priorities
1) Test with daughter, gather feedback
2) Iterate based on what we learn
3) Add categories/tiers if she masters current words

---

## Handoff

**Next step**: Human testing (not an agent)

Open `index.html` in Chrome and test with your daughter. Observe:
- Does she understand what to do?
- Does she know where the Enter key is?
- Is the celebration satisfying?
- Does TTS pronounce words clearly?
- How long does she stay engaged?

**After testing, bring feedback to one of these agents**:

| Feedback type | Agent | Example prompt |
|---------------|-------|----------------|
| UI/visual tweaks | `ux-ui` | "Make the input box bigger, add a visual Enter key hint" |
| More/different words | `content-builder` | "Add 20 more words including her name and favorite animals" |
| Game mechanics changes | `game-designer` | "Add a progress bar, make celebration longer" |
| Learning progression | `learning-designer` | "Add difficulty levels, track mastery" |
| Technical/architecture | `tech-architect` | "Add offline support, restructure code" |
| Bug fixes | `qa` | "Fix the double-init race condition" |
