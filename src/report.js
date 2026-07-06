import { howToFix } from './fixes.js';

const SEVERITIES = ['critical', 'serious', 'moderate', 'minor'];

// Weight each severity when estimating a 0-100 score. Heavier penalties for
// the impacts that most affect real users.
const SEVERITY_WEIGHTS = {
  critical: 10,
  serious: 6,
  moderate: 3,
  minor: 1,
};

/**
 * Derive a WCAG success criterion number (e.g. "1.1.1") from an axe rule's
 * tags. axe encodes criteria as tags like "wcag111" or "wcag1412".
 *
 * @param {string[]} tags
 * @returns {string|null}
 */
function wcagCriterion(tags = []) {
  for (const tag of tags) {
    const match = /^wcag(\d)(\d)(\d+)$/.exec(tag);
    if (match) {
      const [, principle, guideline, criterion] = match;
      return `${principle}.${guideline}.${criterion}`;
    }
  }
  return null;
}

/**
 * Transform raw axe results into a report grouped by severity, plus an
 * estimated accessibility score and per-severity counts.
 *
 * @param {string} url - The scanned URL.
 * @param {import('axe-core').AxeResults} results - Raw axe output.
 * @returns {object} Structured report.
 */
export function buildReport(url, results) {
  const bySeverity = {
    critical: [],
    serious: [],
    moderate: [],
    minor: [],
  };

  for (const rule of results.violations) {
    // axe uses null impact only for passes; violations always have one, but
    // guard anyway and bucket unknowns as "minor".
    const impact = SEVERITIES.includes(rule.impact) ? rule.impact : 'minor';
    bySeverity[impact].push({
      rule: rule.id,
      wcagCriterion: wcagCriterion(rule.tags),
      description: rule.description,
      affectedElements: rule.nodes.length,
      howToFix: howToFix(rule),
      helpUrl: rule.helpUrl,
    });
  }

  const counts = {};
  for (const severity of SEVERITIES) {
    counts[severity] = bySeverity[severity].length;
  }

  const totalViolations = SEVERITIES.reduce((sum, s) => sum + counts[s], 0);

  return {
    url,
    scannedAt: new Date().toISOString(),
    standard: 'WCAG 2.2 AA',
    engine: {
      axeCore: results.testEngine?.version ?? 'unknown',
    },
    score: estimateScore(bySeverity),
    summary: {
      totalViolations,
      totalAffectedElements: SEVERITIES.reduce(
        (sum, s) => sum + bySeverity[s].reduce((n, v) => n + v.affectedElements, 0),
        0,
      ),
      passes: results.passes.length,
      incomplete: results.incomplete.length,
      counts,
    },
    violations: bySeverity,
  };
}

/**
 * Estimate a 0-100 accessibility score. Every affected element contributes a
 * weighted penalty; a clean page scores 100.
 *
 * @param {Record<string, Array>} bySeverity
 * @returns {number}
 */
function estimateScore(bySeverity) {
  let penalty = 0;
  for (const severity of SEVERITIES) {
    for (const violation of bySeverity[severity]) {
      penalty += SEVERITY_WEIGHTS[severity] * violation.affectedElements;
    }
  }
  return Math.max(0, Math.round(100 - penalty));
}

// ---- Console rendering -----------------------------------------------------

const SEVERITY_LABELS = {
  critical: 'CRITICAL',
  serious: 'SERIOUS ',
  moderate: 'MODERATE',
  minor: 'MINOR   ',
};

function scoreVerdict(score) {
  if (score >= 90) return 'Excellent';
  if (score >= 75) return 'Good';
  if (score >= 50) return 'Needs work';
  return 'Poor';
}

/**
 * Print a readable, human-facing summary of a report to stderr so that stdout
 * stays reserved for clean JSON.
 *
 * @param {object} report - Output of buildReport().
 */
export function printConsoleSummary(report) {
  const { url, score, summary } = report;
  const line = '─'.repeat(60);

  const out = [];
  out.push('');
  out.push(line);
  out.push('  AccessGuard — WCAG 2.2 AA scan');
  out.push(line);
  out.push(`  URL:   ${url}`);
  out.push(`  Score: ${score}/100  (${scoreVerdict(score)})`);
  out.push('');
  out.push('  Violations by severity:');
  for (const severity of SEVERITIES) {
    const count = summary.counts[severity];
    out.push(`    ${SEVERITY_LABELS[severity]}  ${count}`);
  }
  out.push('');
  out.push(
    `  ${summary.totalViolations} rule(s) failed across ` +
      `${summary.totalAffectedElements} element(s).`,
  );
  out.push(`  ${summary.passes} check(s) passed, ${summary.incomplete} need review.`);
  out.push(line);
  out.push('');

  process.stderr.write(out.join('\n'));
}
