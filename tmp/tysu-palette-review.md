# TYSU colour hierarchy review

User request: apply 60/30/10, substantially improve dark mode and gently align light mode. Local changes only. No GitHub operation or deployment.

Direction retained: TYSU admissions route, campus imagery, blue brand and a small lime signature. Layout, content, navigation, stored data and AI actions unchanged.

## Material hierarchy

- Base: light canvas #F6F8FB and white surfaces; dark graphite #12161D with #1A2029 surfaces.
- Supporting areas: powder blue #E5EDF9 in light mode; slate blue #233247 in dark mode.
- Focused accents: action blue #285ED7 / #3968CF, softened lime #D4E99B, small active markers.
- Poster, dashboard next task, account next task and essay guidance use supporting surface roles rather than the colour of a primary button.
- Entire lime route card removed in favour of a small lime arrow marker. Active account/essay tiles are soft selected surfaces.

60/30/10 is the visual area budget for interface chrome across page content. Photographs retain natural colour and percentages adapt to viewport/content rather than being fabricated exact pixel measurements.

## Verification

- Browser review at 1440x960, 900x900 and 390x844. Landing, dashboard, account and essay pages inspected. No horizontal overflow at checked widths.
- Actual computed palette: 35 foreground/background pairs per theme. Minimum 4.62:1 light and 4.65:1 dark, no pairs below 4.5:1. Includes body roles, selected/supporting surfaces, buttons, hover colours, lime and markers.
- Mobile active account icon corrected after its icon background becomes transparent. Final dark icon #A8C8FA against selected #26384E.
- Theme-colour meta follows the actual canvas token, verified #12161D / #F6F8FB.
- No browser console errors. No AI requests or data entry. Original RU/light/overview restored; temporary browser tabs closed and viewport override reset.
- npm build passed. Existing 245 tests passed. App lint and whitespace checks passed.
- Existing Vite native-config import and bundle-size warnings remain.

Screenshots: C:/Users/Chach/.codex/visualizations/2026/11/02/01a19d35-c896-7242-8f9f-395513f1058d/tysu-palette/

An isolated landing fixture was used with in-memory storage and real components so no user route had to be reset. Its three source files were removed after QA.
