# Components

Tokens come from `tokens.json` through Tailwind classes (`bg-surface`, `text-muted`, `rounded-md`, `text-read`).
Never use raw hex in a component. Icons are from Lucide (ISC licence). All labels are our own words.

Focus ring everywhere: `outline 2px solid accent, offset 2px`, shown on `:focus-visible` only.
Motion: `fast` for hover/press, `base` for opening and closing. All motion is turned off under `prefers-reduced-motion`.

```
Button
  variants  primary, secondary, ghost, danger, icon
  sizes     sm 32px, md 40px, lg 48px (icon: square)
  states    default, hover, active, focus-visible, disabled, loading
  tokens    primary: bg accent / hover accent-hover, text on-accent; secondary: bg bg, border border-input, text ink;
            ghost: transparent, hover surface; danger: bg danger, text on-danger; radius md; font sm/600
  a11y      real <button>; icon-only buttons need aria-label; loading sets aria-busy and keeps the label
            (spinner is decorative, aria-hidden)
  used on   all

TextField / TextArea
  variants  text, email, url, textarea (auto-grow, max 60vh)
  states    default, focus-visible, error, disabled
  tokens    bg bg, border border-input (error: danger), radius md, text base, label sm/600, help and error xs
  a11y      <label for>; help and error text linked with aria-describedby; aria-invalid on error;
            error text says what to do ("Paste a link that starts with https://")
  used on   S02, S03, S06, S07

ProviderButton  (sign in with Google)
  variants  google
  states    default, hover, focus-visible, loading
  tokens    secondary Button
  a11y      text label "Continue with Google". Use Google's official button assets at build time:
            their brand rules apply, so don't draw your own G
  used on   S02, S03

Dialog / Sheet
  variants  centered dialog (≥ md), bottom sheet (< md)
  states    opening, open, closing
  tokens    panel bg surface-raised, radius lg, shadow pop; backdrop overlay at 50% opacity
  a11y      Radix Dialog: focus trapped and returned to the trigger, Esc closes, aria-labelledby the title,
            page behind is inert
  used on   S05, S10, S11, S12

DocCard
  variants  text, link, file (Lucide icon: file-text, link, file)
  states    default, hover, focus-visible, processing (spinner + "Preparing…"), failed (danger text + Retry)
  tokens    bg surface-raised, border border, radius md, shadow card on hover; title base/600, meta xs muted;
            progress bar 4px accent on surface
  a11y      the whole card is one link (title is the accessible name); progress has aria-label "38% listened";
            the delete menu is a separate button, not nested in the link
  used on   S04

EmptyState
  variants  library-empty, bookmarks-empty
  states    —
  tokens    text muted, title lg, centered, max-width 360px
  a11y      plain text plus one primary action button
  used on   S04, S12

Dropzone
  variants  —
  states    idle, drag-over (border accent, bg surface), uploading (progress bar), error
  tokens    border 2px dashed border-input, radius lg
  a11y      a real <button> opens the file picker, so drag-and-drop is never the only way in;
            accepted types listed in the help text; upload progress uses <progress> with a label
  used on   S08

ReadingView  (the highlighted text)
  variants  —
  states    idle, current sentence (bg highlight-soft), current word (bg highlight), user scrolled away
            (show a "Back to current" button)
  tokens    font serif, text read, max-width reading, color ink
  a11y      each word is a <span>; clicking a word seeks there. One keyboard-reachable "Play from here"
            per paragraph (not per word: 10,000 tab stops is unusable). The moving highlight is not
            announced (aria-live off), because screen reader users hear the audio already
  used on   S01, S09

PlayerBar
  variants  full (S09), mini (S04 while something is playing)
  states    playing, paused, buffering (spinner on play button), disabled (no audio yet)
  tokens    bg surface-raised, top border border, height player, shadow pop
  a11y      a <section aria-label="Player">; play/pause is one toggle button with aria-pressed;
            ±15 s buttons labelled; Space = play/pause and ←/→ = ±15 s when focus is not in a text field
  used on   S01, S04, S09

Scrubber
  variants  —
  states    idle, hover (thumb grows), dragging (time tooltip)
  tokens    track surface, fill accent, thumb accent 14px
  a11y      Radix Slider: role slider, aria-valuetext "4 minutes 10 seconds of 22 minutes"; arrow keys step 5 s
  used on   S09

SpeedControl
  variants  —
  states    default, open
  tokens    ghost Button showing "1.25×"
  a11y      a native <select> with options 0.5–4.0×, so keyboard and screen reader support come free
  used on   S09

VoiceRow
  variants  default, custom
  states    default, hover, selected (check icon + accent border), previewing (play becomes stop)
  tokens    radius md, name base/600, accent and language xs muted
  a11y      the list is a radiogroup; each row is a radio with the voice name; the preview button is
            separate and labelled "Preview <name>"
  used on   S01, S10

Toast
  variants  info, success, error
  states    shown, dismissed (auto after 5 s; errors stay until closed)
  tokens    bg ink, text bg, radius md, shadow pop
  a11y      one aria-live region (polite; errors assertive); never the only place an error shows
  used on   all

SidebarNav
  variants  expanded (≥ lg, width sidebar), collapsed to a top bar (< lg)
  states    item default, hover, active (bg surface, text ink, 600)
  tokens    bg bg, right border border
  a11y      <nav aria-label="Main">; active link has aria-current="page"
  used on   S04, S13

UsageMeter
  variants  —
  states    normal, low (< 10% left: warning), empty (danger + explanation)
  tokens    bar 8px, track surface, fill accent / warning / danger; label sm, numbers tabular
  a11y      <meter> with a text equivalent: "41,200 of 200,000 characters used this month"
  used on   S09, S13
```

Not doing: dark mode. It isn't in `features.csv`. If it's added, it means a second set of colour values
under the same names, checked with `contrast.py` again.
