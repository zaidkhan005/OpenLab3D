# ADR-0016: Experiments stay "experimental" after numerical reference cases pass

Status: **Accepted (implementation decision, 2026-12-23)**.

## Context

All four built-in experiments now have validation records with passing
automated cases against analytic reference values (`tests/validation.test.ts`).
It would be easy to read "validation record present with passed cases" as
"validated". That would overstate what was tested:

- The runs were executed on a Linux development container (Node.js 24), not on
  Windows or macOS, and not inside WKWebView or WebView2.
- No webcam, headset, physical apparatus or instrument was used.
- No seated or standing user has completed the procedure (usability,
  category 4).
- Instrument parameters (resolution, noise, calibration uncertainty, burette
  tolerance) are declared simulation assumptions, not manufacturer data.
- The titration steepest-point estimate depends on the volume spacing chosen by
  the user; coarse spacing gives a correspondingly coarse estimate.

The validation policy (`docs/scientific-validation/validation-policy.md`) and
the package specification reserve `validated` for an experiment whose validation
record has status `validated`.

## Decision

1. All four experiments keep `validationStatus: "experimental"` and
   `validationRecord.status: "experimental"`.
2. A validation record may list passing numerical cases with measured errors,
   but it must also list "remaining verification" items.
3. An experiment may change to `validated` only when all of the following are
   recorded with evidence:
   - numerical reference cases pass in the released build (re-run, not copied);
   - the experiment completes end-to-end on Windows 10/11 and macOS arm64 in
     the packaged app (or a documented equivalent);
   - the procedure is completed with alternative controls only (category 1/4
     usability check) by at least one seated and one standing participant, with
     notes kept locally (no upload);
   - an independent subject reviewer has read the validation record,
     assumptions and limitations.
4. The UI always shows the validation status next to the experiment name.

## Consequences

- Reports and the UI label results as "experimental · reference cases pass".
- The owner or a reviewer can see exactly which claims are backed by evidence.
- Any change to a solver version resets the question: re-run
  `tests/validation.test.ts` before reusing the measured errors.
