#!/usr/bin/env node
import { scanUrl } from './scanner.js';
import { buildReport, printConsoleSummary } from './report.js';

const USAGE = `AccessGuard — WCAG 2.2 AA accessibility scanner

Usage:
  npm run scan -- <url> [--out <file>]
  node src/scan.js <url> [--out <file>]

Arguments:
  <url>          Absolute URL of the page to scan (http/https).

Options:
  --out <file>   Also write the JSON report to <file>.
  -h, --help     Show this help.

Output:
  A JSON report is written to stdout. A human-readable summary is
  written to stderr, so you can safely pipe or redirect the JSON, e.g.
  npm run scan -- https://example.com > report.json
`;

function parseArgs(argv) {
  const args = { url: null, out: null };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      args.help = true;
    } else if (arg === '--out') {
      args.out = argv[++i];
    } else if (!arg.startsWith('-') && !args.url) {
      args.url = arg;
    }
  }
  return args;
}

function normalizeUrl(input) {
  // Default to https:// when the user omits the scheme.
  const withScheme = /^https?:\/\//i.test(input) ? input : `https://${input}`;
  return new URL(withScheme).toString();
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.help || !args.url) {
    process.stderr.write(USAGE);
    process.exit(args.help ? 0 : 1);
  }

  let url;
  try {
    url = normalizeUrl(args.url);
  } catch {
    process.stderr.write(`Invalid URL: ${args.url}\n`);
    process.exit(1);
  }

  process.stderr.write(`Scanning ${url} ...\n`);

  let results;
  try {
    results = await scanUrl(url);
  } catch (err) {
    process.stderr.write(`\nScan failed: ${err.message}\n`);
    process.exit(1);
  }

  const report = buildReport(url, results);

  const json = JSON.stringify(report, null, 2);
  process.stdout.write(json + '\n');

  if (args.out) {
    const { writeFile } = await import('node:fs/promises');
    await writeFile(args.out, json + '\n', 'utf8');
    process.stderr.write(`\nReport written to ${args.out}\n`);
  }

  printConsoleSummary(report);

  // Exit non-zero when there are critical or serious violations, so the
  // scanner is usable as a CI gate.
  const blocking = report.summary.counts.critical + report.summary.counts.serious;
  process.exit(blocking > 0 ? 2 : 0);
}

main();
