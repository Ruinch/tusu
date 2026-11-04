# TYSU product design system

TYSU helps students in Kazakhstan choose an education route, compare programmes and prepare applications. Its interface makes the next decision understandable, with its evidence beside it.

## Direction

- **Product:** a personal admissions workspace for school and college students.
- **Character:** confident, curious, human; the working screens remain clear and focused.
- **World:** an admissions route sheet: profile, destinations, requirements, dates.
- **Moments:** the campus poster on the landing page and the real next task in the workspace.
- **Signature:** a numbered route with a fine connecting line, used for real sequences rather than as a background ornament.

The existing TYSU mark and cobalt remain. The platform font stack supports Russian, Kazakh and English without an external font request.

## Shared foundation

The only colour authority is src/index.css. Components use --product-* tokens. Feature styles may alias those tokens, but do not introduce another material palette.

Light: canvas #F6F8FB, surface #FFFFFF, muted surface #EEF2F7, ink #202E41, secondary #566579, muted #5C6B7E. Brand blue #2863DF and accessible blue ink #2454B2 connect the interface to the logo. Icy blue #E7EEFB marks selected controls. Supporting feature surfaces use #E5EDF9 with #21344F ink and #4F647F secondary text.

Dark: graphite canvas #12161D, surface #1A2029, muted surface #232B36, raised #2B3543, ink #EDF1F6, secondary #B0BDCD, muted #9CACC1. The brand becomes #8FB8F7 with #A8C8FA for blue text. Supporting feature surfaces use slate blue #233247 with #EDF1F6 ink and #B5C4D7 secondary text.

A primary control uses #285ED7 with white text in light mode, #3968CF in dark mode. Lime #D4E99B with #293A17 ink marks the main invitation, the arrow key in shared actions and small selection details. Lime is not a success signal. Supporting cards remain white or their dark-theme equivalent. Semantic colours keep their textual labels and real success, caution and error meanings. Source uncertainty stays visible.

The user's 60/30/10 rule is the visual hierarchy for interface colour: about 60% neutral canvas and ordinary surfaces, 30% supporting blue areas, and up to 10% brighter actions and details. This is a composition guide across changing content and viewport sizes, not a promise of exact pixel percentages. Photographs keep their natural colours. Large posters, next-task blocks and essay guidance use feature/poster roles rather than the bright action fill. Active navigation uses a soft selected surface with small markers. Lime never fills an entire supporting card.

## Typography

- Interface: system-ui, Segoe UI and platform fallbacks.
- Working page title: 28–32px, weight 500; phone 26–28px.
- Section title: 20–24px, weight 500.
- Body: 14–16px; supporting text: at least 12px.
- Landing title: 38-92px, weight 750, two lines, white and icy blue on the brand-blue poster.
- Use sentence case and normal tracking on small text.
- Numbers use tabular figures. Monospace is reserved for codes.

## Geometry

- 4px base grid; related content 8–16px, groups 24px, sections 32–48px.
- Desktop outer width 1280px with 32px gutters; mobile gutters 16px.
- Working panels radius 16px, cards and controls 12px. Shared actions use 16px corners around a 36px arrow key; the landing uses larger 24-32px fields.
- Working surfaces use a fine border or a tone step. Action buttons have restrained tactile depth. The paper route preview has a physical overlap and soft shadow.
- Floating menus and dialogs have a stronger elevation shadow.
- Avoid nested card frames when a divider or section spacing works.

## Navigation and interaction

Four stable areas: Overview, Profile, Choice, Plan. Secondary pages remain in their existing groups. Atlas, Compass and document tools keep their entry points.

On phones the four areas form a bottom dock. Contextual tabs remain above the page; page actions stay in the document, and content reserves dock/safe-area space.

Interactive touch targets are at least 44px. Inputs have labels; dialogs have accessible names. Keep the shared modal focus, history and scroll-lock behaviour.

Hover changes colour or surface over 160ms. An action presses to scale .96 and its arrow moves one pixel. Controls never combine two scale effects. Loading animations indicate actual work. The landing has a short masked title entrance. Reduced motion keeps all content visible and removes press travel.

## Content preservation

Keep all existing routes, calculations, stored profiles, source and licence details, admission uncertainty, local tasks, exports and RU/KK/EN translations. A fit index is never an admission probability. No invented customers, totals, results or features.

Each view answers one concrete question first: where to start; what is known about the profile; what needs attention; which programmes fit; how options differ; what the next task is.

## Verification

Build and existing domain tests; browser checks across desktop, tablet and phone widths, both themes, language switching, all seven stages, Atlas, Compass and overlays.

The redesign follows the Unslop workflow by Damir Sokolovsky, [heydamir/unslop](https://github.com/heydamir/unslop), CC BY 4.0. The existing four-area navigation remains. The user requested brand blue, then a more engaging direction for young applicants.

## Landing: campus poster

Design-taste direction: Loud and flat, seed 1017393498, brand palette and type retained. One blue poster with a human campus scene leads; the four actual route steps form a single band below it. The direction's duration-weighted bar becomes equal route stages because TYSU does not promise task durations. The proposed eight-row board becomes the actual two-tool Compass section; no extra tools or rows are invented. No stock Water-set photographs are used.

Subject inventory: TYSU's original blue cube mark; applicants in Kazakhstan; school and college routes; Kazakhstan and international applications; the user's study year; academic results and exam combinations; verified programme requirements; a four-stage personal route; Atlas campus material; Compass behaviour and career-interest questionnaires; personal application tasks.

Idea: the applicant's own choices become the navigation of their admissions story. The live element lets a visitor choose interests, a place to study or an application plan, shows what that path involves, and opens the corresponding real tool. The selection is local component state; it does not change a saved profile.

The campus image is a generated campaign scene, not a photograph of TYSU users or a named institution. No customer count, outcome, testimonial or admissions claim is inferred from it. Source, prompt and asset details are recorded in src/assets/tysu-campus-life.md.

The page uses the real route steps and real Compass counts. The main CTA opens the existing profile form; the secondary CTA opens Atlas. RU, KK and EN are maintained. Working screens keep the same calculations and stored data.

## Fresh detail system

The user chose blue, icy blue and a little lime. The large hero now includes a study-route preview, a small paper card of real input categories, the actual study year and a compact route sequence. University/college preview choices remain local and change the illustration only. They do not write a profile. The dashboard date note formats the real next task's personal planning date and does not claim an official external deadline.

ActionButton supplies one consistent arrow-key detail for landing, Compass and the next-task action. Other existing primary actions use the same colour, weight, stroke and press tokens. Header tools, language choices, workspace tabs, selected form options and radio answers have distinct active states. Input focus wins over input hover. Disabled controls do not respond to hover or press.

The legacy utility bridge matches complete base class tokens or anchored opacity variants. A hover token is resolved only during hover. Decorative icon tiles and chat messages no longer inherit the primary action fill. This distinction must survive further styling changes.

Use ordinary hyphens or rephrase sentences instead of using em dashes in interface copy.

## Account and essay pages

Account and essay work now live inside the site's main region, under the shared header. They use document scrolling. Account has a persistent identity rail and Overview, Chach and Portfolio destinations. Auth, privacy, calendar and programme details retain their existing dialog behaviour where needed. The header wordmark is TYSU without the route subtitle, centred vertically beside the original mark. Essay studio has its own visible header shortcut.

Essay studio follows Plan, Draft and Review. Programme choice expands inline with search and progressive results. Application context stays compact; programme sources and unverified-cycle reminders remain visible. Profile material and paragraph starters expand on demand. The editor grows with its contents. Drafts, manual checks and feedback remain separate for each programme during the current page session; switching workspace pages does not unmount the account or studio state. Refresh still requires the user to copy or download an essay first, as the UI explains.

Workspace hashes support direct account and essay entry and native Back/Forward. A transition from a dialog replaces that dialog's history guard, and page scroll resets after dialog cleanup. The originating Compass or Atlas section stays available when returning from account or essay. No navigation action writes profile answers, marks tasks complete or sends an AI request.
