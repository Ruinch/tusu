# Fresh detail verification

The user selected blue, icy blue and a little lime, and asked for detail in large blocks as well as small controls. The user also requested ordinary hyphens instead of em dashes.

Implemented: one shared ActionButton with a 36px arrow key, lime/brand/surface roles, restrained depth, .96 press and reduced-motion fallback; named legacy AI controls now use primary action styling. Base utility tokens no longer accidentally match hover variants. Header tools, language controls, workspace navigation, forms, selected answers, roadmap, timer and essay actions share consistent weights and states. Input focus wins over input hover.

Hero: local university/college route preview, real input categories on the paper card, study year, actual route sequence and lime primary action. Preview selection changes only component state. Dashboard: the actual next task's date is rendered in a date note and retains personal-plan wording.

Browser checks used supported CUA APIs: 1440, 768, 390 and 320px; RU/light, KK/dark and EN/light; overview, local route toggle, real blank profile, assistant disclosure, actual stored dashboard. No profile field or assessment answer was submitted. No AI analysis was triggered. Document overflow observed as zero in checked views. At 390px the dashboard main action ends at765px and the dock begins at774px, so the button remains clear.

Input focus and helper action colours were inspected from the rendered page. Contrast calculations: white on brand 5.45:1; lime label 10.62:1; blue ink on ice 6.36:1. Tablet preview label collisions and caption overlap found during review were fixed. Hero action focus uses a visible lime outline on blue.

Production build passes; all240 existing tests pass; targeted oxlint clean; git diff --check clean. Existing large-bundle warning remains. No new tests mirroring CSS were added. The standalone browser inspector was not run; visual review used CUA. Source checks covered reduced motion and disabled hover/press. Not every hover and press was captured at slowed animation speed.

Final screenshots are in the task's visualizations folder under tysu-fresh. Temporary isolated component fixture files were removed. The preview server and owned browser tab were stopped. No remote GitHub action, commit, push or deployment was performed.
