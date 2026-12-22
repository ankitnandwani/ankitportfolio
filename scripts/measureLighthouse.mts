#!/usr/bin/env node

/**
 * Measures the production build with Lighthouse.
 *
 * The tool is run on demand: it is not a dependency of the repository and it
 * is not part of the pipeline. The pipeline keeps the budget of the size,
 * which is the check that has to run on every push. The numbers of
 * Lighthouse are the numbers of the machine that took them, and they are
 * written down in `docs/performance-results.md` with the settings that took
 * them, so that the next measurement can be compared with them.
 *
 * What the script does:
 *
 * - it starts the production build, the way `npm start` serves it, and it
 *   never measures the development server, whose numbers say nothing about
 *   the site
 * - it measures the four routes that a visitor lands on: the home page, the
 *   page of the projects, the page of the resume and the page of the contact
 * - it measures the home page twice, so that the numbers of a cold cache and
 *   of a warm one are both known
 * - it prints the four scores and the three numbers of PRD §74, and it
 *   prints the name of every target that is not met
 *
 * The three numbers of PRD §74 are LCP, CLS and INP. A laboratory run cannot
 * measure INP, because INP is the time a page answers a real interaction and
 * a laboratory run has none. The laboratory measure that stands in its
 * place is the TBT, the total blocking time, and it is what the script
 * checks and writes down. The truth of the INP is read on a phone, and the
 * steps of that are in `TODO.md`.
 *
 * Usage:
 *
 *   npm run build          # the measurement is of the production build
 *   npm run perf:lighthouse
 *
 * The environment:
 *
 * - `LH_BASE_URL` – the address of a site that is already running. The
 *   script does not start a server of its own when it is given
 * - `LH_PORT` – the port of the server the script starts. The default is
 *   3112
 * - `LH_CHROME` – the path of the browser the tool uses. The default is the
 *   one the tool finds itself
 */

import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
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
const ROUTES = ['/', '/projects', '/resume', '/contact'];

/**
 * The port the server of the script listens on when the script starts it.
 */
const DEFAULT_PORT = 3112;

/**
 * How long the script waits for the server of the build to answer.
 */
const SERVER_TIMEOUT_MS = 60000;

/**
 * How long the tool is given for one route.
 */
const LIGHTHOUSE_TIMEOUT_MS = 300000;

/**
 * The targets of PRD §108 and of PRD §74.
 *
 * The scores are a percentage and the numbers are in the unit of their
 * measure. The TBT stands in the place of the INP, because a laboratory run
 * cannot measure the INP.
 */
const TARGETS = {
  performance: 90,
  accessibility: 95,
  bestPractices: 95,
  seo: 95,
  lcpMs: 2500,
  cls: 0.1,
  tbtMs: 200,
} as const;

/**
 * The names of the targets, as they are written in the document of the
 * results.
 */
const TARGET_NAMES: Record<string, string> = {
  performance: 'Performance',
  accessibility: 'Accessibility',
  bestPractices: 'Best Practices',
  seo: 'SEO',
  lcpMs: 'LCP',
  cls: 'CLS',
  tbtMs: 'TBT (the laboratory stand-in of the INP)',
};

/**
 * The scores of one measurement.
 */
interface LighthouseScores {
  performance: number;
  accessibility: number;
  bestPractices: number;
  seo: number;
}

/**
 * The numbers of one measurement.
 */
interface LighthouseMetrics {
  /** The largest contentful paint, in milliseconds. */
  lcpMs: number;
  /** The cumulative layout shift. */
  cls: number;
  /** The total blocking time, in milliseconds. */
  tbtMs: number;
}

/**
 * One measurement of one route.
 */
interface Measurement {
  /** The route that was measured. */
  route: string;
  /** The run: the first one is the cold one and the second one is the warm one. */
  run: 'cold' | 'warm';
  /** The four scores of Lighthouse. */
  scores: LighthouseScores;
  /** The three numbers of PRD §74. */
  metrics: LighthouseMetrics;
  /** The version of the tool that took the measurement. */
  lighthouseVersion: string;
  /** The version of the browser that took the measurement. */
  chromeVersion: string;
}

/**
 * A target that was not met.
 */
interface TargetFailure {
  /** The route the failure belongs to. */
  route: string;
  /** The run the failure belongs to. */
  run: string;
  /** The name of the target. */
  target: string;
  /** The number that was measured. */
  value: number;
  /** The number the target asks for. */
  limit: number;
  /** The unit of the number. */
  unit: string;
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
 * @returns The version of Lighthouse, or a word that says it is not there.
 */
function lighthouseVersion(): string {
  const result = spawnSync('npx', ['--yes', 'lighthouse', '--version'], {
    encoding: 'utf8',
    timeout: LIGHTHOUSE_TIMEOUT_MS,
  });

  const version = (result.stdout ?? '').trim().split('\n').pop() ?? '';

  return version.length > 0 ? version : 'not known';
}

/**
 * Reads the version of the browser that the tool uses.
 *
 * @returns The version of Chrome, or a word that says it is not known.
 */
function chromeVersion(): string {
  const candidates = [
    process.env.LH_CHROME,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter((candidate): candidate is string => typeof candidate === 'string');

  for (const candidate of candidates) {
    if (!existsSync(candidate)) {
      continue;
    }

    const result = spawnSync(candidate, ['--version'], { encoding: 'utf8' });

    const version = (result.stdout ?? '').trim();

    if (version.length > 0) {
      return version;
    }
  }

  return 'not known';
}

/**
 * Runs the tool against one route and reads its report.
 *
 * @param url The address of the page that is measured.
 * @param reportPath The file the report is written into.
 * @param warm Whether the storage of the browser is kept, which is the warm
 *   run.
 * @returns The report of the tool.
 */
function runLighthouse(url: string, reportPath: string, warm: boolean): unknown {
  const args = [
    '--yes',
    'lighthouse',
    url,
    '--output=json',
    `--output-path=${reportPath}`,
    '--only-categories=performance,accessibility,best-practices,seo',
    '--quiet',
    '--chrome-flags=--headless=new',
  ];

  if (warm) {
    // The storage of the browser is kept, so the second run of the home page
    // is the one that is made with a warm cache.
    args.push('--disable-storage-reset');
  }

  const result = spawnSync('npx', args, {
    encoding: 'utf8',
    timeout: LIGHTHOUSE_TIMEOUT_MS,
  });

  if (result.error) {
    throw new Error(`The tool could not be run: ${result.error.message}`);
  }

  if (result.status !== 0 && !existsSync(reportPath)) {
    throw new Error(
      `The tool stopped with the code ${result.status ?? 'unknown'}.\n${result.stderr ?? ''}`
    );
  }

  if (!existsSync(reportPath)) {
    throw new Error('The tool wrote no report.');
  }

  return JSON.parse(readFileSync(reportPath, 'utf8'));
}

/**
 * Reads the scores and the numbers out of the report of the tool.
 *
 * @param report The report of the tool.
 * @returns The scores and the numbers.
 */
function readReport(report: unknown): { scores: LighthouseScores; metrics: LighthouseMetrics } {
  const typed = report as {
    categories?: Record<string, { score?: number | null }>;
    audits?: Record<string, { numericValue?: number | null }>;
  };

  const score = (name: string): number => {
    const value = typed.categories?.[name]?.score;

    return typeof value === 'number' ? Math.round(value * 100) : 0;
  };

  const metric = (name: string): number => {
    const value = typed.audits?.[name]?.numericValue;

    return typeof value === 'number' ? value : Number.NaN;
  };

  return {
    scores: {
      performance: score('performance'),
      accessibility: score('accessibility'),
      bestPractices: score('best-practices'),
      seo: score('seo'),
    },
    metrics: {
      lcpMs: Math.round(metric('largest-contentful-paint')),
      cls: Number(metric('cumulative-layout-shift').toFixed(4)),
      tbtMs: Math.round(metric('total-blocking-time')),
    },
  };
}

/**
 * Checks the targets of PRD §108 and of PRD §74 against one measurement.
 *
 * @param measurement The measurement that is checked.
 * @returns The targets that are not met.
 */
function checkTargets(measurement: Measurement): TargetFailure[] {
  const failures: TargetFailure[] = [];

  const score = (target: 'performance' | 'accessibility' | 'bestPractices' | 'seo') => {
    const value = measurement.scores[target];

    if (value < TARGETS[target]) {
      failures.push({
        route: measurement.route,
        run: measurement.run,
        target: TARGET_NAMES[target],
        value,
        limit: TARGETS[target],
        unit: 'points',
      });
    }
  };

  score('performance');
  score('accessibility');
  score('bestPractices');
  score('seo');

  if (measurement.metrics.lcpMs >= TARGETS.lcpMs) {
    failures.push({
      route: measurement.route,
      run: measurement.run,
      target: TARGET_NAMES.lcpMs,
      value: measurement.metrics.lcpMs,
      limit: TARGETS.lcpMs,
      unit: 'ms',
    });
  }

  if (measurement.metrics.cls >= TARGETS.cls) {
    failures.push({
      route: measurement.route,
      run: measurement.run,
      target: TARGET_NAMES.cls,
      value: measurement.metrics.cls,
      limit: TARGETS.cls,
      unit: '',
    });
  }

  if (measurement.metrics.tbtMs >= TARGETS.tbtMs) {
    failures.push({
      route: measurement.route,
      run: measurement.run,
      target: TARGET_NAMES.tbtMs,
      value: measurement.metrics.tbtMs,
      limit: TARGETS.tbtMs,
      unit: 'ms',
    });
  }

  return failures;
}

/**
 * Prints the measurements.
 *
 * @param measurements The measurements that were taken.
 */
function printMeasurements(measurements: Measurement[]): void {
  console.log('=== SCORES ===');
  console.log('Route       Run   Performance  Accessibility  Best Practices  SEO');
  console.log('----------  ----  -----------  -------------  --------------  ---');

  for (const measurement of measurements) {
    const { performance, accessibility, bestPractices, seo } = measurement.scores;

    console.log(
      `${measurement.route.padEnd(11)} ${measurement.run.padEnd(5)} ` +
        `${String(performance).padStart(11)}  ${String(accessibility).padStart(13)}  ` +
        `${String(bestPractices).padStart(14)}  ${String(seo).padStart(3)}`
    );
  }

  console.log('');
  console.log('=== NUMBERS OF PRD §74 ===');
  console.log('Route       Run   LCP          CLS     TBT');
  console.log('----------  ----  -----------  ------  ----------');

  for (const measurement of measurements) {
    const { lcpMs, cls, tbtMs } = measurement.metrics;

    console.log(
      `${measurement.route.padEnd(11)} ${measurement.run.padEnd(5)} ` +
        `${(String(lcpMs) + ' ms').padStart(11)}  ${String(cls).padStart(6)}  ` +
        `${(String(tbtMs) + ' ms').padStart(10)}`
    );
  }

  console.log('');
}

/**
 * Prints the measurements as a table of Markdown, so that the document of
 * the results holds the numbers the way they were measured.
 *
 * @param measurements The measurements that were taken.
 */
function printMarkdown(measurements: Measurement[]): void {
  console.log(
    '| Route | Run | Performance | Accessibility | Best Practices | SEO | LCP | CLS | TBT |'
  );
  console.log(
    '| ----- | --- | ----------- | ------------- | -------------- | --- | --- | --- | --- |'
  );

  for (const measurement of measurements) {
    const { performance, accessibility, bestPractices, seo } = measurement.scores;
    const { lcpMs, cls, tbtMs } = measurement.metrics;

    console.log(
      `| \`${measurement.route}\` | ${measurement.run} | ${performance} | ${accessibility} | ` +
        `${bestPractices} | ${seo} | ${lcpMs} ms | ${cls} | ${tbtMs} ms |`
    );
  }
}

/**
 * Runs the whole measurement.
 */
async function main(): Promise<void> {
  if (!existsSync(BUILD_DIR)) {
    console.error(`There is no build in ${BUILD_DIR}.`);
    console.error(
      'Run `npm run build` before this script: the tool measures the production build.'
    );
    process.exit(1);
  }

  const externalUrl = process.env.LH_BASE_URL;
  let baseUrl = externalUrl ?? '';
  let stop: (() => void) | null = null;

  if (!externalUrl) {
    const port = Number(process.env.LH_PORT ?? DEFAULT_PORT);
    const server = await startServer(port);

    if (!server) {
      console.error('The server of the build could not be started.');
      process.exit(1);
    }

    baseUrl = server.baseUrl;
    stop = server.stop;
  }

  const reportDir = path.join(os.tmpdir(), 'perf-lighthouse');
  mkdirSync(reportDir, { recursive: true });

  const toolVersion = lighthouseVersion();
  const browserVersion = chromeVersion();
  const measurements: Measurement[] = [];

  try {
    for (const route of ROUTES) {
      const url = `${baseUrl}${route}`;
      const reportPath = path.join(reportDir, `report-${route.replace(/\//g, '_') || 'home'}.json`);

      console.error(`Measuring ${url}...`);
      const report = runLighthouse(url, reportPath, false);
      const { scores, metrics } = readReport(report);

      measurements.push({
        route,
        run: 'cold',
        scores,
        metrics,
        lighthouseVersion: toolVersion,
        chromeVersion: browserVersion,
      });

      // The home page is measured twice, so that the numbers of a cold cache
      // and of a warm one are both known.
      if (route === '/') {
        console.error(`Measuring ${url} again, with a warm cache...`);
        const warmReport = runLighthouse(url, reportPath, true);
        const warm = readReport(warmReport);

        measurements.push({
          route,
          run: 'warm',
          scores: warm.scores,
          metrics: warm.metrics,
          lighthouseVersion: toolVersion,
          chromeVersion: browserVersion,
        });
      }
    }
  } catch (error) {
    console.error(
      `The measurement failed: ${error instanceof Error ? error.message : String(error)}`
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

  printMeasurements(measurements);

  console.log('=== THE TOOL ===');
  console.log(`Lighthouse: ${toolVersion}`);
  console.log(`Browser: ${browserVersion}`);
  console.log('');

  const failures = measurements.flatMap(checkTargets);

  console.log('=== THE TARGETS ===');
  console.log(
    `Performance ${TARGETS.performance}+, Accessibility ${TARGETS.accessibility}+, ` +
      `Best Practices ${TARGETS.bestPractices}+, SEO ${TARGETS.seo}+, ` +
      `LCP < ${TARGETS.lcpMs} ms, CLS < ${TARGETS.cls}, TBT < ${TARGETS.tbtMs} ms`
  );
  console.log('');

  if (failures.length === 0) {
    console.log('Every target was met.');
  } else {
    console.log('=== TARGETS THAT ARE NOT MET ===');

    for (const failure of failures) {
      console.log(
        `  ✗ ${failure.route} (${failure.run}): ${failure.target} is ${failure.value}${failure.unit} ` +
          `and the target is ${failure.limit}${failure.unit}`
      );
    }
  }

  console.log('');
  console.log('=== THE TABLE FOR THE DOCUMENT ===');
  printMarkdown(measurements);

  process.exit(failures.length === 0 ? 0 : 1);
}

await main();
