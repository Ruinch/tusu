# TYSU Product Design System

TYSU is a calm admissions workspace, not a marketing toy and not an enterprise control panel. The interface should make a complex route feel understandable, trustworthy, and actionable for a student using either a phone or a desktop.

## Product character

- **Clear before clever.** One obvious next action on every screen.
- **Academic, not bureaucratic.** Precise structure, plain language, generous reading space.
- **Evidence-led.** Sources, requirements, deadlines, and uncertainty stay visible.
- **Human.** The product addresses a student, not a database record.

## Visual direction

The system combines Linear-like information precision with the quiet confidence of a modern financial product. It must still feel distinctly TYSU through its blue mark, directional motif, and admissions-focused information hierarchy.

### Color

- Canvas: `#F5F7FB` / dark `#07111F`
- Surface: `#FFFFFF` / dark `#0D1929`
- Raised surface: `#F8FAFD` / dark `#122238`
- Text: `#101828` / dark `#F4F7FB`
- Muted text: `#66758A` / dark `#9FB0C6`
- Line: `#DCE3ED` / dark `#263A54`
- Brand: `#1769E0` with stronger `#0B4FBD`
- Warning and success are semantic accents only; they never replace the brand color.

Use one strong blue action per composition. Gradients are reserved for a small brand signal or a major Atlas feature, never for routine cards.

### Type

Use the system UI stack for performance and reliable Cyrillic/Kazakh coverage. Headings use compact negative tracking; body text remains neutral and readable. Monospace is reserved for identifiers and numeric data, not section titles.

### Shape and depth

- Page section radius: `18px`
- Card radius: `14px`
- Control radius: `10–12px`
- Pills only for statuses, filters, and language choices
- Hairline borders do most hierarchy work; shadows are low and sparse

### Spacing

Base unit is 4px. Common gaps are 8, 12, 16, 24, 32, and 48px. Desktop content is capped at 1280px. Mobile pages use 16px gutters and respect safe areas.

## Interaction

- All controls have visible hover, active, focus-visible, disabled, and loading states.
- Touch targets are at least 44px.
- Motion is short and functional: 140–220ms. Reduced-motion preferences are respected.
- Modals lock the document behind them and contain overscroll.
- Navigation names destinations. It does not expose the old seven-step implementation model.

## Composition rules

- Start a page with its purpose and next decision, not a decorative banner.
- Avoid grids of equal generic cards. Use hierarchy: one primary action, supporting facts, then deeper tools.
- Repeated data uses rows or lists; cards group concepts, not every sentence.
- Empty states explain what happened and give a useful next action.
- Mobile layouts recompose into a single reading flow; they do not merely shrink desktop columns.

## Accessibility and content

- Body text maintains WCAG AA contrast in both themes.
- Icon-only controls always have accessible names and tooltips where meaning is not obvious.
- Native buttons perform actions; links navigate.
- Labels remain visible for inputs. Errors are placed next to the field and announced when appropriate.
- Russian, Kazakh, and English strings must survive expansion without clipping.

## Guardrails

Preserve existing routes, calculations, profile data, Atlas, Chach, Compass, essay tools, and analytics events. A visual refactor may reorganize presentation, but it must not change admission logic or discard user data.
