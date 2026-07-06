# accessguard-scanner

A simple, working web accessibility scanner. It loads a live website in
headless Chromium (via [Playwright](https://playwright.dev/)) and runs a full
**WCAG 2.2 Level AA** audit with
[axe-core](https://github.com/dequelabs/axe-core), then produces a JSON report
grouped by severity plus a readable console summary.

> This is **Step 1: the scanning engine only** — a command-line tool. No web
> UI and no database yet.

## Requirements

- Node.js 18 or newer

## Install

```bash
npm install
```

`npm install` runs `playwright install chromium` automatically to download the
headless browser the scanner drives. If your environment already ships a
Chromium build, you can skip the download with
`npm install --ignore-scripts` and point the scanner at it (see
[Environment variables](#environment-variables)).

## Usage

```bash
npm run scan -- <url>
```

The `--` is required so npm forwards the URL to the script. Examples:

```bash
# Scan a site (scheme defaults to https:// if omitted)
npm run scan -- https://example.com
npm run scan -- example.com

# Save the JSON report to a file as well
npm run scan -- https://example.com --out report.json

# Redirect just the JSON to a file (the summary prints to stderr)
npm run scan -- https://example.com > report.json
```

You can also invoke the script directly:

```bash
node src/scan.js https://example.com
```

### Output

The scanner writes two things:

- **JSON report to stdout** — machine-readable, grouped by severity.
- **Human-readable summary to stderr** — estimated score and per-severity
  counts. Because the summary goes to stderr, you can pipe/redirect the JSON
  cleanly.

Example console summary:

```
────────────────────────────────────────────────────────────
  AccessGuard — WCAG 2.2 AA scan
────────────────────────────────────────────────────────────
  URL:   https://example.com/
  Score: 34/100  (Poor)

  Violations by severity:
    CRITICAL  3
    SERIOUS   4
    MODERATE  0
    MINOR     0

  7 rule(s) failed across 9 element(s).
  11 check(s) passed, 0 need review.
────────────────────────────────────────────────────────────
```

### JSON report shape

Violations are grouped under `violations` by severity
(`critical` / `serious` / `moderate` / `minor`). Each violation includes the
rule name, its WCAG success criterion, a description, the number of affected
elements, and a short "how to fix" hint:

```json
{
  "url": "https://example.com/",
  "scannedAt": "2026-07-05T20:08:49.798Z",
  "standard": "WCAG 2.2 AA",
  "engine": { "axeCore": "4.12.1" },
  "score": 34,
  "summary": {
    "totalViolations": 7,
    "totalAffectedElements": 9,
    "passes": 11,
    "incomplete": 0,
    "counts": { "critical": 3, "serious": 4, "moderate": 0, "minor": 0 }
  },
  "violations": {
    "critical": [
      {
        "rule": "image-alt",
        "wcagCriterion": "1.1.1",
        "description": "Ensure <img> elements have alternative text ...",
        "affectedElements": 1,
        "howToFix": "Add a descriptive alt attribute to the image, or alt=\"\" if it is purely decorative.",
        "helpUrl": "https://dequeuniversity.com/rules/axe/4.12/image-alt"
      }
    ],
    "serious": [],
    "moderate": [],
    "minor": []
  }
}
```

### Estimated score

The score is a rough 0–100 health indicator, starting at 100 and subtracting a
weighted penalty for every affected element (critical = 10, serious = 6,
moderate = 3, minor = 1). It is a quick signal, not an official WCAG grade.

### Exit codes

The tool is usable as a CI gate:

| Exit code | Meaning                                              |
| --------- | ---------------------------------------------------- |
| `0`       | No critical or serious violations                    |
| `2`       | One or more critical/serious violations were found   |
| `1`       | Bad usage or the scan failed (e.g. page unreachable) |

## Environment variables

| Variable                      | Purpose                                                                      |
| ----------------------------- | ---------------------------------------------------------------------------- |
| `CHROMIUM_EXECUTABLE_PATH`    | Use a specific Chromium binary instead of Playwright's managed download.     |
| `HTTPS_PROXY` / `https_proxy` | Route the browser's traffic through an egress proxy (localhost is bypassed). |

## Project structure

```
src/
  scan.js      CLI entry point (argument parsing, output, exit codes)
  scanner.js   Launches Chromium and runs the axe-core WCAG 2.2 AA scan
  report.js    Builds the severity-grouped report and console summary
  fixes.js     Short "how to fix" hints per rule
```

## License

MIT
