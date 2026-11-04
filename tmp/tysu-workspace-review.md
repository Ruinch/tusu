# Account and essay workspace review

Local implementation only. No GitHub operation or deployment.

- Account, portfolio and Chach verified as normal main-page content under one header. No dialog or nested vertical scroller in the working page.
- Header subtitle removed; TYSU vertically centred with its mark. Essay studio has a dedicated shortcut and active state.
- Essay plan, draft and review verified in light and dark themes at 1440 x 960 and 390 x 844. No horizontal overflow.
- A 1,585-character temporary essay expanded its editor to 1,261 pixels with overflow hidden, matching scroll height. Text survived account navigation and native Back, and switching to another programme and back. Test text was then cleared. No AI request was sent.
- An unsent Chach message survived account tab switches and native Back. Test text was cleared afterwards.
- Programme search filtered Yessenov. A separate essay opened blank and the original programme draft remained intact.
- Programme-specific essay entry from the D. Serikbayev card opened the matching institution with no dialog and scroll at zero.
- Calendar opened on the studio; native Back dismissed only the calendar and kept the active review step.
- Compass -> account -> native Back restored Compass.
- Essay tabs support arrow keys. RU, KK and EN labels verified.
- Escape in the programme selector returns keyboard focus to the programme trigger; keyboard focus remains visible on the work area.
- A fresh direct load of #essay after all edits produced no browser console errors. Earlier editing-session React dependency warnings were from Fast Refresh while changing hook arrays and did not recur on a fresh load.
- Registration entry from AuthGate opened the existing registration form in isolated in-memory test storage. No real account, consent or credentials were changed.
- Root account/profile/task data were not edited. Language/theme restored to RU/light; original overview stage restored for completion.

Validation: npm build passed; 245 Node tests passed including five new URL/history regression tests. Targeted lint has only the existing AppContext Fast Refresh export warnings. Vite retains the existing native config import and bundle size warnings.

Screenshots: C:/Users/Chach/.codex/visualizations/2026/11/02/01a19d35-c896-7242-8f9f-395513f1058d/tysu-workspace/
