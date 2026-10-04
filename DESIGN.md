# TYSU product design system

TYSU is a trustworthy admissions workspace for students aged roughly 14–19. It should feel grown-up and credible without becoming corporate, cold, childish, or game-like.

## Design direction

- **Metaphor:** a clear navigation instrument for a complicated admissions route.
- **Personality:** focused, optimistic, energetic, calm under pressure.
- **Visual variance:** 6/10. Pages may have a distinct hero or signal, but controls stay familiar.
- **Motion intensity:** 4/10. Movement explains a state change; it never competes with reading.
- **Information density:** 6/10. Enough evidence for decisions, split into scannable layers.

## Colour

- Canvas: cool near-white `#F4F7FC`; dark canvas `#07111F`.
- Surface: white; dark surface `#0D1929`.
- Ink: deep slate `#101828`; dark ink `#F4F7FB`.
- Muted text: `#66758A`; dark muted `#A5B5C9`.
- Brand: cobalt `#1267E8`; strong cobalt `#084EB9`.
- Energy accent: cyan is allowed only inside brand gradients and small progress signals. It is not a second button colour.
- Semantic colours are reserved for verified success, caution, and error states.

Contrast must meet WCAG AA. Never use colour as the only state indicator.

## Typography

- Use the platform UI stack (`system-ui`, Segoe UI, SF Pro) for speed and native clarity.
- Display headings: 700–760 weight, tight tracking, balanced wrapping.
- Body copy: 14–16 px, 1.55–1.7 line height, `text-wrap: pretty`.
- Supporting text never drops below 12 px on mobile.
- Use tabular numerals for scores, dates, deadlines, and progress.
- Monospace is limited to real codes and identifiers, not section decoration.

## Spacing and shape

- Base grid: 4 px; common rhythm: 8 / 12 / 16 / 24 / 32 / 48.
- Main desktop content width: 1280 px; reading width: 720–800 px.
- Panel radius: 18 px; card radius: 14 px; control radius: 11 px.
- A child surface must have a smaller radius than its parent.
- Pills are only for compact filters, status, and tags—not generic containers.

## Surfaces and elevation

- Borders create structure; shadows indicate real elevation only.
- Default panel: one subtle border plus a low cool shadow.
- Raised sheets and menus: stronger soft shadow and opaque surface.
- Avoid stacked glass, heavy blur, glow, and multiple framed layers.
- Every screen needs one clear visual anchor; secondary cards must recede.

## Navigation

- Desktop uses four stable product areas: Overview, Profile, Choice, Plan.
- Mobile uses the same four areas in a bottom dock and a small contextual switcher above content.
- Active state combines colour, a surface change, and a position/indicator cue.
- Mobile touch targets are at least 44×44 px and safe areas are respected.

## Motion

- Route/page transitions: 320–440 ms, `power2.out`, opacity plus 8–14 px vertical transform only.
- Hover/press feedback: 140–180 ms; press may scale to 0.98.
- Repeated ambient motion must be faint, slow, and pause under reduced motion.
- Never animate layout properties such as width, height, top, or left.
- `prefers-reduced-motion` must result in a complete, immediately visible interface.

## Mobile rules

- Design for 320, 360, 390, and 430 px widths before treating mobile as complete.
- Keep one scroll owner per screen/modal.
- A viewport should expose the current context, the next useful action, and no more than two competing primary actions.
- Long forms use clear grouped sections, horizontal section shortcuts, and full-width choices.
- Bottom navigation floats within the safe area; page content reserves its full height.

## Voice

- Speak to the student directly, plainly, and respectfully.
- Prefer a useful next action over motivational filler.
- Explain uncertainty honestly; fit indexes are not admission probabilities.
- Avoid bureaucratic wording, childish rewards, and false urgency.

## Do / do not

Do use a strong route/progress cue, one cobalt action, real source status, concise cards, visible focus, and restrained responsive motion.

Do not use rainbow accents, gratuitous gradients, excessive eyebrows, fake dashboards, tiny helper text, constant animation, giant rounded rectangles, or identical cards at every hierarchy level.

## Token contract

Components consume `--product-*` tokens. Feature-local tokens may exist only as aliases to them and must not introduce a separate palette. Supporting text is never smaller than 12 px on mobile, touch targets are at least 44×44 px, and reduced motion removes transition transforms. Visual work must preserve routes, calculations, stored profile data, accessibility, and RU/KK/EN expansion.
