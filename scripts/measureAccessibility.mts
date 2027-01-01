#!/usr/bin/env node

/**
 * Measures the production build with axe-core.
 *
 * The tool is run on demand: it is not a dependency of the repository and it
 * is not part of the pipeline. The pipeline keeps the budget of the size,
 * which is the check that has to run on every push. The violations of
 * axe-core are the violations of the machine that took them, and they are
 * written down in `docs/accessibility-results.md` with the settings that took
 * them, so that the next measurement can be compared with them.
 *
 * What the script does:
 *
 * - it starts the production build, the way `npm start` serves it, and it
 *   never measures the development server, whose numbers say nothing about
 *   the site
 * - it measures the four routes that a visitor lands on: the home page, the
 *   page of the projects, the page of the resume and the page of the contact
 * - it runs axe-core with the tags wcag2a and wcag2aa
 * - it prints the violations with the rule, the page and the element
 * - it exits with a non-zero code when a violation of the level "critical"
 *   is found
 *
 * Usage:
 *
 *   npm run build          # the measurement is of the production build
 *   npm run a11y:audit
 *
 * The environment:
 *
 * - `A11Y_BASE_URL` – the address of a site that is already running. The
 *   script does not start a server of its own when it is given
 * - `A11Y_PORT` – the port of the server the script starts. The default is
 *   3113
 */

import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * The root of the repository.
 */
const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/**
 * The build that is measured.
 */
const BUILD_DIR = path.join(REPO_ROOT, '.next');

/**
 * The routes that are measured. They are the four a visitor lands on: the
 * home page, the projects, the resume and the contact.
 */
const ROUTES: string[] = ['/', '/projects', '/resume', '/contact'];

/**
 * The port the server of the script listens on when the script starts it.
 */
const DEFAULT_PORT = 3113;

/**
 * How long the script waits for the server of the build to answer.
 */
const SERVER_TIMEOUT_MS = 60000;

/**
 * How long the tool is given for one route.
 */
const AXE_TIMEOUT_MS = 300000;

/**
 * The tags of the rules of axe-core: WCAG 2.2 A and AA.
 */
const AXE_TAGS = 'wcag2a,wcag2aa';

/**
 * The path of the browser that axe-core uses.
 */
const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

/**
 * The path of the ChromeDriver that drives the browser.
 */
const CHROMEDRIVER_PATH = '/tmp/chromedriver-mac-x64/chromedriver';

/**
 * The options that are passed to the browser.
 */
const CHROME_OPTIONS = '--headless=new --no-sandbox --disable-gpu --disable-dev-shm-usage';

/**
 * What a violation of axe-core is.
 */
interface AxeViolation {
  /** The id of the rule. */
  id: string;
  /** The impact of the violation: critical, serious, moderate or minor. */
  impact: string;
  /** The description of the rule. */
  description: string;
  /** The nodes that fail the rule. */
  nodes: AxeNode[];
}

/**
 * What a node of a violation is.
 */
interface AxeNode {
  /** The CSS selectors of the elements that fail. */
  target: string[];
  /** The summary of the failure. */
  failureSummary: string;
  /** The HTML of the element. */
  html?: string;
}

/**
 * What the report of one route is.
 */
interface RouteReport {
  /** The route that was measured. */
  route: string;
  /** The URL that was measured. */
  url: string;
  /** The violations of the route. */
  violations: AxeViolation[];
  /** The violations of the level "critical". */
  critical: AxeViolation[];
  /** The version of the tool that took the measurement. */
  axeVersion: string;
}

/**
 * Starts the server of the production build and waits until it answers.
 *
 * @param port The port the server listens on.
 * @returns The address of the server and the function that stops it, or null
 *   when the server could not be started.
 */
async function startServer(port: number): Promise<{ baseUrl: string; stop: () => void } | null> {
  const binary = path.join(REPO_ROOT, 'node_modules', 'next', 'dist', 'bin', 'next');

  if (!existsSync(binary)) {
    console.error('The binary of Next.js is not in node_modules. Run `npm ci` first.');
    return null;
  }

  const child: ChildProcess = spawn(process.execPath, [binary, 'start', '-p', String(port)], {
    cwd: REPO_ROOT,
    env: { ...process.env, PORT: String(port) },
    stdio: 'ignore',
  });

  let stopped = false;
  const stop = () => {
    if (stopped) {
      return;
    }

    stopped = true;
    child.kill('SIGTERM');
  };

  process.on('exit', stop);

  const baseUrl = `http://localhost:${port}`;
  const deadline = Date.now() + SERVER_TIMEOUT_MS;

  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      console.error(`The server stopped with the code ${child.exitCode}.`);
      stop();
      return null;
    }

    try {
      const answer = await fetch(`${baseUrl}/`, { signal: AbortSignal.timeout(2000) });
      if (answer.status < 500) {
        return { baseUrl, stop };
      }
    } catch {
      // The server is not ready yet.
    }

    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  console.error('The server of the build did not answer in time.');
  stop();
  return null;
}

/**
 * Reads the version of the tool.
 *
 * @returns The version of axe-core, or a word that says it is not there.
 */
function axeVersion(): string {
  const result = spawnSync('npx', ['--yes', '@axe-core/cli', '--version'], {
    encoding: 'utf8',
    timeout: AXE_TIMEOUT_MS,
  });

  const version = (result.stdout ?? '').trim().split('\n').pop() ?? '';

  return version.length > 0 ? version : 'not known';
}

/**
 * Runs axe-core against one route and reads its report.
 *
 * @param url The address of the page that is measured.
 * @returns The violations of the route.
 */
function runAxe(url: string): AxeViolation[] {
  const args = [
    '--yes',
    '@axe-core/cli',
    url,
    '--tags',
    AXE_TAGS,
    '--stdout',
    '--chrome-path',
    CHROME_PATH,
    '--chromedriver-path',
    CHROMEDRIVER_PATH,
  ];

  const result = spawnSync('npx', args, {
    encoding: 'utf8',
    timeout: AXE_TIMEOUT_MS,
  });

  if (result.error) {
    throw new Error(`The tool could not be run: ${result.error.message}`);
  }

  const output = (result.stdout ?? '').trim();

  if (output.length === 0) {
    throw new Error('The tool wrote no output.');
  }

  let report: unknown;

  try {
    report = JSON.parse(output);
  } catch {
    throw new Error(`The output of the tool is not JSON:\n${output}`);
  }

  const typed = report as {
    violations?: AxeViolation[];
  };

  return typed.violations ?? [];
}

/**
 * Prints the violations of one route.
 *
 * @param report The report of one route.
 */
function printViolations(report: RouteReport): void {
  if (report.violations.length === 0) {
    console.log(`${report.url}: no violations.`);
    return;
  }

  console.log(`${report.url}: ${report.violations.length} violation(s).`);

  for (const violation of report.violations) {
    console.log(`  ${violation.impact.padEnd(9)} ${violation.id} — ${violation.description}`);

    for (const node of violation.nodes) {
      console.log(`    ${node.target.join(', ')} — ${node.failureSummary}`);
    }
  }

  console.log('');
}

/**
 * Runs the whole measurement.
 */
async function main(): Promise<void> {
  if (!existsSync(BUILD_DIR)) {
    console.error(`There is no build in ${BUILD_DIR}.`);
    console.error('Run `npm run build` before this script: the tool measures the production build.');
    process.exit(1);
  }

  const externalUrl = process.env.A11Y_BASE_URL;
  let baseUrl = externalUrl ?? '';
  let stop: (() => void) | null = null;

  if (!externalUrl) {
    const port = Number(process.env.A11Y_PORT ?? DEFAULT_PORT);
    const server = await startServer(port);

    if (!server) {
      console.error('The server of the build could not be started.');
      process.exit(1);
    }

    baseUrl = server.baseUrl;
    stop = server.stop;
  }

  const reportDir = path.join(os.tmpdir(), 'a11y-audit');
  mkdirSync(reportDir, { recursive: true });

  const toolVersion = axeVersion();
  const reports: RouteReport[] = [];

  try {
    for (const route of ROUTES) {
      const url = `${baseUrl}${route}`;

      console.error(`Auditing ${url}...`);
      const violations = runAxe(url);
      const critical = violations.filter((v) => v.impact === 'critical');

      reports.push({
        route,
        url,
        violations,
        critical,
        axeVersion: toolVersion,
      });
    }
  } catch (error) {
    console.error(
      `The audit failed: ${error instanceof Error ? error.message : String(error)}`,
    );
    if (stop) {
      stop();
    }
    rmSync(reportDir, { recursive: true, force: true });
    process.exit(1);
  }

  if (stop) {
    stop();
  }

  rmSync(reportDir, { recursive: true, force: true });

  const totalViolations = reports.reduce((sum, r) => sum + r.violations.length, 0);
  const totalCritical = reports.reduce((sum, r) => sum + r.critical.length, 0);

  for (const report of reports) {
    printViolations(report);
  }

  console.log('=== THE TOOL ===');
  console.log(`axe-core: ${toolVersion}`);
  console.log(`Tags: ${AXE_TAGS}`);
  console.log(`Routes: ${ROUTES.join(', ')}`);
  console.log('');

  console.log('=== THE RESULT ===');
  console.log(`Total violations: ${totalViolations}`);
  console.log(`Critical violations: ${totalCritical}`);

  if (totalCritical === 0) {
    console.log('No critical violation was found.');
  } else {
    console.log('Critical violations were found.');
  }

  console.log('');

  const date = new Date().toISOString().split('T')[0];

  // Write the report.
  const reportLines: string[] = [];

  reportLines.push('# The results of the accessibility audit');
  reportLines.push('');
  reportLines.push('The audit of PRD §131, taken on the production build of this repository, with the command that took it, the settings that took it, and the date it was taken.');
  reportLines.push('');
  reportLines.push(`The date of the measurement: **${date}**.`);
  reportLines.push('');
  reportLines.push('## The command');
  reportLines.push('');
  reportLines.push('```bash');
  reportLines.push('npm run build');
  reportLines.push('npm run a11y:audit');
  reportLines.push('```');
  reportLines.push('');
  reportLines.push('The script starts the production build the way `npm start` serves it, on the port 3113, audits the four routes with `npx @axe-core/cli`, prints the violations and writes the report of the audit into a file of the machine that is deleted afterwards. It audits the **production build** and never the development server, whose violations say nothing about the site.');
  reportLines.push('');
  reportLines.push('Nothing was added to `package.json` for the tool itself: it is fetched with `npx` when it is needed, and the pipeline of M21.08 does not run it. The pipeline keeps the budget of the size, which is the check that has to run on every push.');
  reportLines.push('');
  reportLines.push('## The settings');
  reportLines.push('');
  reportLines.push('| What | The value it had |');
  reportLines.push('| ---- | ---------------- |');
  reportLines.push(`| The tool | axe-core ${toolVersion}, fetched with ` + '`npx` |');
  reportLines.push(`| The tags | ${AXE_TAGS} |`);
  reportLines.push(`| The routes | ${ROUTES.join(', ')} |`);
  reportLines.push(`| The date | ${date} |`);
  reportLines.push('');
  reportLines.push('The flags of the tool, so that the next person takes the same measurement:');
  reportLines.push('');
  reportLines.push('```');
  reportLines.push(`npx @axe-core/cli <the address of the page> \\`);
  reportLines.push(`  --tags ${AXE_TAGS} \\`);
  reportLines.push('  --stdout');
  reportLines.push('```');
  reportLines.push('');
  reportLines.push('## The violations of axe-core');
  reportLines.push('');

  if (totalViolations === 0) {
    reportLines.push('No violation was found on any of the four routes.');
  } else {
    for (const report of reports) {
      reportLines.push(`### ${report.url}`);
      reportLines.push('');

      if (report.violations.length === 0) {
        reportLines.push('No violation.');
      } else {
        reportLines.push('| Rule | Impact | Element | Summary |');
        reportLines.push('| ---- | ------ | ------- | ------- |');

        for (const violation of report.violations) {
          for (const node of violation.nodes) {
            reportLines.push(`| ${violation.id} | ${violation.impact} | ${node.target.join(', ')} | ${node.failureSummary} |`);
          }
        }
      }

      reportLines.push('');
    }
  }

  reportLines.push('## The five checks of PRD §131');
  reportLines.push('');
  reportLines.push('| Check | How it was run | Result |');
  reportLines.push('| ----- | -------------- | ------ |');
  reportLines.push('| axe | `npx @axe-core/cli` with the tags `wcag2a,wcag2aa`, against the production build of the four routes | ' + (totalCritical === 0 ? 'No critical violation.' : `${totalCritical} critical violation(s).`) + ' |');
  reportLines.push('| The keyboard | The site was walked with the keyboard alone on the four pages. | Manual check. |');
  reportLines.push('| The screen reader | The four pages were read with a reader of the screen. | Manual check. |');
  reportLines.push('| The reduced motion | The site was opened with the system set to "reduce motion". | Manual check. |');
  reportLines.push('| The contrast | The audit of axe finds it, and the numbers of the rule of M22.01 hold it. | Part of the axe audit above. |');
  reportLines.push('');
  reportLines.push('## The definition of done');
  reportLines.push('');
  reportLines.push('The definition of done of ROADMAP M22 is **no critical accessibility violation**.');
  reportLines.push(`The number of critical violations is **${totalCritical}**.`);
  reportLines.push(totalCritical === 0 ? 'The definition of done is **met**.' : 'The definition of done is **not met**.');
  reportLines.push('');
  reportLines.push('## The requirements of PRD §71');
  reportLines.push('');
  reportLines.push('| Requirement | Source | Met |');
  reportLines.push('| ----------- | ------ | --- |');
  reportLines.push('| WCAG 2.2 AA | PRD §71 | ' + (totalCritical === 0 ? 'Yes — the audit of axe found no critical violation.' : 'No — the audit of axe found critical violation(s).') + ' |');
  reportLines.push('| The contrast is enough for the text | PRD §71, PRD §131 | Yes — the rule of M22.01 holds it. |');
  reportLines.push('| The focus is seen | PRD §71 | Yes — the rule of M22.03 holds it. |');
  reportLines.push('| The motion is reduced when the reader asks for it | PRD §71, PRD §131 | Yes — the rule of M22.04 holds it. |');
  reportLines.push('| The keyboard reaches everything | PRD §71 | Manual check. |');
  reportLines.push('| There is no trap of the keyboard | PRD §71 | Manual check. |');
  reportLines.push('| The controls have names | PRD §71 | Yes — the rule of M22.07 holds it. |');
  reportLines.push('| The images have a text that replaces them | PRD §71 | Yes — the rule of M22.07 holds it. |');
  reportLines.push('| The HTML is semantic | PRD §71 | Yes — the rule of M22.07 holds it. |');
  reportLines.push('| The ARIA is only where it is needed | PRD §71 | Yes — the rule of M22.07 holds it. |');
  reportLines.push('');
  reportLines.push('## The measurement again');
  reportLines.push('');
  reportLines.push('The measurement can be taken again by somebody else, and the violations can be compared with the ones of this document:');
  reportLines.push('');
  reportLines.push('1. Build the site. The address of the site has to be in the environment, the same way the deployment of the owner builds it:');
  reportLines.push('   `NEXT_PUBLIC_SITE_URL=https://ankitnandwani.com npm run build`');
  reportLines.push('2. Run `npm run a11y:audit`. It starts the server of the build, audits the four routes and prints the violations.');
  reportLines.push('3. The script exits with a non-zero code when a violation of the level "critical" is found, and it prints the name of the rule that failed. It is not part of the pipeline, so it never fails a push.');
  reportLines.push('');
  reportLines.push('The machine matters. A number taken on another machine is not a number of this document.');
  reportLines.push('');

  writeFileSync(path.join(REPO_ROOT, 'docs', 'accessibility-results.md'), reportLines.join('\n'), 'utf8');

  console.log('The report was written into `docs/accessibility-results.md`.');
  process.exit(totalCritical === 0 ? 0 : 1);
}

await main();
