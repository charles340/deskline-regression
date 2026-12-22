import { appendFileSync } from 'node:fs';
import type {
  FullResult,
  Reporter,
  TestCase,
  TestResult,
} from '@playwright/test/reporter';

/**
 * Writes a table of results to the summary page of a GitHub Actions run, so
 * the outcome can be read there without opening the HTML report. Outside
 * GitHub Actions it does nothing.
 */
export default class SummaryReporter implements Reporter {
  // Keyed by test id, so a retried test is listed once with its last result.
  private readonly finished = new Map<
    string,
    { test: TestCase; result: TestResult }
  >();

  onTestEnd(test: TestCase, result: TestResult) {
    // The setup project only saves sign-in cookies. It is not a test case.
    if (test.parent.project()?.name === 'setup') return;
    this.finished.set(test.id, { test, result });
  }

  onEnd(result: FullResult) {
    const file = process.env.GITHUB_STEP_SUMMARY;
    if (!file) return;

    const tests = [...this.finished.values()].sort((a, b) =>
      a.test.title.localeCompare(b.test.title),
    );
    const failed = tests.filter((t) => !t.test.ok()).length;
    const skipped = tests.filter((t) => t.result.status === 'skipped').length;
    const passed = tests.length - failed - skipped;

    const lines = [
      '## Deskline regression tests',
      '',
      `${passed} passed, ${failed} failed, ${skipped} skipped in ${seconds(result.duration)}.`,
      '',
      '| Result | Test | Time |',
      '| --- | --- | --- |',
      ...tests.map(({ test, result: last }) => {
        const outcome = test.ok() ? last.status : 'FAILED';
        const title = test.title.replaceAll('|', '\\|');
        return `| ${outcome} | ${title} | ${seconds(last.duration)} |`;
      }),
      '',
    ];
    if (process.env.DESKLINE_REF) {
      lines.push(`Deskline commit: \`${process.env.DESKLINE_REF}\``, '');
    }
    appendFileSync(file, lines.join('\n'));
  }
}

function seconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)} s`;
}
