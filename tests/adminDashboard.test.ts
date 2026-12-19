/**
 * THE ADMIN DASHBOARD'S NUMBERS, pinned where they can be pinned.
 *
 * §3 of the brief is a list of things the dashboard may not do — no invented
 * figures, no hardcoded totals, no metric that exists to fill a card — and the
 * reason those are worth a test rather than a review is that every one of them
 * FAILS SILENTLY. A number inflated by a hand-written credit, a label that names
 * films while counting series, a `0h` beside a user who watched 59 minutes: none
 * of these throws. They render, and they are read as fact.
 *
 * WHAT THIS FILE CAN AND CANNOT PROVE. `TEST_DATABASE_URL` is unset here, so no
 * test in this suite can run a query and see a result — a database-backed test
 * would report SKIPPED, and a skipped test is not evidence. So the SQL is pinned
 * as SOURCE TEXT: that the viewing queries on `/api/admin/stats` all draw the
 * same line between observed viewing and admin credit, and that the one query
 * allowed to cross it is the one whose meaning requires crossing it. That is
 * weaker than executing the queries and it is stated as such; what it does prove
 * is the property a reviewer cannot check by reading 170 lines of SQL, and it is
 * the property that regresses the moment someone adds a query.
 *
 * The formatter is pinned by EXECUTION, because it is pure: `formatWatchTime` is
 * called with real values and the exact strings are compared.
 */

import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {describe, it} from 'node:test';

import {formatSignedWatchTime, formatWatchTime} from '../utils/formatDuration';
import {translations} from '../lib/translations';

const readSource = (relative: string): string =>
  readFileSync(path.join(process.cwd(), ...relative.split('/')), 'utf8');

/** The source with comments stripped, for assertions about CODE. */
const readCode = (relative: string): string =>
  readSource(relative)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^[ \t]*\/\/.*$/gm, '');

describe('formatWatchTime renders the minutes it is given', () => {
  it('never shows zero hours for a duration under an hour', () => {
    // THE REGRESSION. `Math.floor(59 / 60)}h` is `0h`, and that is what two of
    // the three call sites rendered: a user who watched 59 minutes was shown as
    // having watched nothing, in a column an admin reads to decide a rank.
    assert.equal(formatWatchTime(59), '59min');
    assert.notEqual(formatWatchTime(59), '0h');
    assert.equal(formatWatchTime(1), '1min');
    assert.equal(formatWatchTime(30), '30min');
  });

  it('drops the remainder only when there is none', () => {
    assert.equal(formatWatchTime(60), '1h');
    assert.equal(formatWatchTime(61), '1h 1min');
    assert.equal(formatWatchTime(210), '3h 30min');
    assert.equal(formatWatchTime(600), '10h');
    assert.equal(formatWatchTime(3599), '59h 59min');
  });

  it('treats no minutes, a negative, and a non-number as no minutes', () => {
    // An adjustment that has not been applied, or a SUM over no rows, is an
    // absence of minutes. `-1h` and the literal text `NaN` are both values that
    // are not values, and `NaN` is what `parseInt(undefined)` produces.
    for (const value of [0, -1, -60, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      assert.equal(formatWatchTime(value), '0min', `${value} must render as no minutes`);
    }
  });
});

describe('formatSignedWatchTime keeps a debit readable', () => {
  it('renders a negative total instead of clamping it to nothing', () => {
    // THE OTHER SILENT ZERO. `/api/admin/watch-time` adds `minutesToAdd` with no
    // sign check, so a DEBIT is a real row — the real database holds one now. The
    // clamping formatter renders it `0min`, which would have the card declare
    // "Manual credits excluded (0min)" over a seven-hour debit: a fabricated
    // number placed exactly where the truth belongs.
    assert.equal(formatSignedWatchTime(-447), '-7h 27min');
    assert.equal(formatSignedWatchTime(-60), '-1h');
    assert.equal(formatSignedWatchTime(-30), '-30min');
    assert.equal(formatSignedWatchTime(-3599), '-59h 59min');
  });

  it('renders a credit exactly as the unsigned formatter does', () => {
    // Signing must not become a second formatting rule: every non-negative input
    // is the same string, which is what keeps this one place to be wrong.
    for (const value of [1, 30, 59, 60, 61, 210, 600, 3599]) {
      assert.equal(formatSignedWatchTime(value), formatWatchTime(value), `${value} must be unchanged`);
    }
  });

  it('prints nothing rather than "-0min" or "-NaN"', () => {
    // A fraction of a minute rounds to no minutes, and no quantity that rounds to
    // zero has a sign worth printing.
    for (const value of [0, -0, 0.4, -0.4, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      assert.equal(formatSignedWatchTime(value), '0min', `${value} must render as no minutes`);
    }
  });
});

describe('the stats route draws one line, and says where it is', () => {
  // COMMENTS STRIPPED, because these are assertions about CODE and the file's own
  // comments name the identifiers being ruled out — "the field is named
  // `totalTitlesWatched` and not `totalMoviesWatched`" is exactly the sentence
  // that makes the absence-pin fire on the documentation of the fix. A test that
  // fails when someone explains the defect is a test that gets deleted.
  const source = readCode('app/api/admin/stats/route.ts');

  it('names the non-viewing media type exactly once, as a constant', () => {
    // The literal used to be written inline in some queries and omitted from
    // others, which is precisely how the page came to disagree with itself.
    assert.match(source, /const ADMIN_ADJUSTMENT = 'admin_adjustment';/);
    assert.doesNotMatch(
      source,
      /NOT IN \('admin_adjustment'\)/,
      'the exclusion must go through the constant, or the next query will forget it',
    );
  });

  it('filters every query that aggregates viewing, and exactly one that does not', () => {
    // Each `pool.query(` template that mentions watch_history is one query. Every
    // one of them aggregates minutes, so every one of them has to decide what
    // counts — except the rank query, which sums a user's CREDITED total on
    // purpose, because crediting an adjustment is the whole point of writing one.
    const queries = source
      .split('pool.query(')
      .slice(1)
      .filter((chunk) => chunk.includes('watch_history'));

    assert.ok(queries.length >= 4, `expected at least 4 watch_history queries, found ${queries.length}`);

    const unfiltered = queries.filter((query) => !query.includes('media_type'));
    assert.equal(
      unfiltered.length,
      1,
      'a query that sums watch_history without deciding what counts is how the total drifted',
    );
    assert.match(unfiltered[0], /LEFT JOIN watch_history wh/, 'the rank query is the exception, and only it');
  });

  it('counts a title as (media_type, media_id) and not as media_id', () => {
    // TMDB ids are namespaced per type: film 1399 and series 1399 are different
    // works, and `COUNT(DISTINCT media_id)` counted them as one.
    assert.doesNotMatch(source, /COUNT\(DISTINCT media_id\)/);
    assert.match(source, /SELECT media_type, media_id FROM watch_history/);
    assert.match(source, /SELECT media_type, media_id FROM anonymous_watch_history/);
  });

  it('reports observed viewing and manual credit as two numbers', () => {
    assert.match(source, /adjustedWatchTime/);
    assert.match(source, /totalWatchTime,/);
    // The renamed field, so the dashboard cannot read the old name and print the
    // number under a label that says "Films".
    assert.doesNotMatch(source, /totalMoviesWatched/);
    assert.match(source, /totalTitlesWatched/);
  });

  it('never parses a count without a radix, so a card cannot render NaN', () => {
    // `Number.parseInt` is the form that carries an explicit radix; a BARE
    // `parseInt(` is the one that can be shadowed and read a count as octal. The
    // lookbehind that would express "not preceded by a dot" needs an ES2018
    // target and this project is on ES2017, so the negative is stated as a match
    // against a preceding non-word, non-dot character — which is exactly what a
    // bare call has and `Number.parseInt` does not.
    const bare = source.match(/(^|[^.\w])parseInt\(/g) ?? [];
    assert.equal(bare.length, 0, `a bare parseInt( survives: ${bare.join(', ')}`);
    assert.match(source, /Number\.parseInt\(String\(value \?\? '0'\), 10\)/, 'and the radix is passed');
    assert.match(source, /const toNumber = /);
  });

  it('converts the aggregate columns before the rows leave the route', () => {
    // THE DEFECT THE USER REPORTED. `SUM()` and `COUNT()` are `bigint` in Postgres
    // and the driver returns `bigint` as a STRING, so `total_minutes` reached the
    // card as "8377". The card's formatter opens with `Number.isFinite`, which does
    // not coerce, so every row of the most-watched list rendered "0min" beside a
    // real total — while the four tiles, which already passed through `toNumber`,
    // were correct. The rows were the one place the conversion was missing.
    const metrics = source.split('const metrics = {').slice(1);
    assert.equal(metrics.length, 1, 'the list rows must be normalized in exactly one place');
    assert.match(metrics[0], /total_minutes: toNumber\(row\.total_minutes\)/);
    assert.match(metrics[0], /viewer_count: toNumber\(row\.viewer_count\)/);

    // `media_id` is an `integer` column and already arrives as a number. Coercing it
    // would be the same class of mistake from the other side: `toNumber` reads a
    // prefix, so it would silently accept "1399abc" as 1399.
    assert.match(metrics[0], /media_id: row\.media_id/);
    assert.doesNotMatch(metrics[0], /media_id: toNumber/);

    // Both branches spread the SAME object, so a row whose artwork lookup failed
    // still carries the real numbers instead of degrading into a second shape the
    // card would have to know about.
    const spreads = metrics[0].match(/\.\.\.metrics,/g) ?? [];
    assert.equal(spreads.length, 2, 'both the enriched and the degraded row carry the metrics');
  });

  it('names the list for what it actually lists', () => {
    // The query has no `media_type` filter on purpose, and on the real database all
    // five rows are series. The heading said "Films" over five series — a label
    // contradicting its own data, the same defect as `totalMoviesWatched`.
    assert.match(source, /const topTitles = await Promise\.all/);
    assert.match(source, /^\s*topTitles,$/m);
    assert.doesNotMatch(source, /topMovies/, 'the old name must be gone from the code');
  });

  it('keeps the database message in the log and out of the response', () => {
    assert.doesNotMatch(source, /error\.message/);
    assert.match(source, /console\.error\('\[admin\/stats\] GET failed:', error\)/);
  });
});

describe('the live admin dashboard reports only what the available telemetry supports', () => {
  const source = readCode('components/admin/Dashboard.tsx');

  it('loads the existing stats and heartbeat endpoints with bounded refresh intervals', () => {
    assert.match(source, /fetch\('\/api\/admin\/stats'/);
    assert.match(source, /fetch\('\/api\/admin\/online'/);
    assert.match(source, /setInterval\(pollPresence, 10_000\)/);
    assert.match(source, /setInterval\(loadStats, 60_000\)/);
  });

  it('distinguishes a request failure and permits retry without discarding live presence', () => {
    assert.match(source, /response\.status === 401 \|\| response\.status === 403/);
    assert.match(source, /setRetry\(v => v \+ 1\)/);
    assert.match(source, /error === 'unavailable'/);
  });

  it('labels totals with their actual scope and does not claim historical averages', () => {
    assert.match(source, /Présences observées/);
    assert.match(source, /inscrits sur 7 jours/);
    assert.match(source, /Temps cumulé déclaré/);
    assert.match(source, /lecture non vérifiée/);
    assert.doesNotMatch(source, /moyenne simultanée/);
    assert.doesNotMatch(source, /spectateurs actifs actuellement/);
  });

  it('offers local search and meaningful presence filters', () => {
    assert.match(source, /Chercher un nom ou contenu/);
    assert.match(source, /Filtrer les présences/);
    assert.match(source, /value="members"/);
    assert.match(source, /value="visitors"/);
    assert.match(source, /value="with-title"/);
    assert.match(source, /haystack\.includes/);
  });

  it('keeps useful last-known state while fetching presence and cleans up polling', () => {
    assert.match(source, /setPresence\(data\)/);
    assert.match(source, /setUpdatedAt\(new Date\(\)\)/);
    assert.match(source, /window\.clearInterval\(liveTimer\)/);
    assert.match(source, /window\.clearInterval\(statsTimer\)/);
  });
});

describe('admin sections have shareable browser history URLs', () => {
  const source = readCode('app/admin/page.tsx');

  it('loads the section query parameter and updates browser history when navigating', () => {
    assert.match(source, /new URLSearchParams\(window\.location\.search\)\.get\('section'\)/);
    assert.match(source, /window\.history\.pushState\(\{ section: sectionId \}/);
    assert.match(source, /window\.addEventListener\('popstate'/);
    assert.match(source, /window\.removeEventListener\('popstate'/);
  });
});

describe('the online presence API returns only data authorized for the caller', () => {
  const source = readCode('app/api/admin/online/route.ts');

  it('requires the live analytics permission and redacts personal identifiers without view_users', () => {
    assert.match(source, /checkAdminAccess\('view_stats'\)/);
    assert.match(source, /permissions\?\.includes\('view_users'\)/);
    assert.match(source, /CASE WHEN \$1::boolean THEN u\.email ELSE NULL END/);
    assert.doesNotMatch(source, /SELECT o\.\*/);
    assert.doesNotMatch(source, /o\.ip_address/);
    assert.doesNotMatch(source, /SELECT o\.session_id/);
  });

  it('declares the heartbeat age and states that playback is not verified', () => {
    assert.match(source, /staleAfterSeconds: 120/);
    assert.match(source, /playbackVerified: false/);
    assert.match(source, /private, no-store/);
  });
});

describe('no admin screen does its own minutes arithmetic any more', () => {
  it('divides no watch-time total by 60 anywhere in components/admin', () => {
    // The bug was two components with their own copy of the same division, one
    // of which dropped the remainder. One formatter, one place to be wrong.
    const directory = path.join(process.cwd(), 'components', 'admin');
    for (const file of readdirSync(directory).filter((name) => name.endsWith('.tsx'))) {
      const source = readCode(`components/admin/${file}`);
      assert.doesNotMatch(
        source,
        /total_watch_time\s*\/\s*60/,
        `${file} must format minutes through formatWatchTime`,
      );
    }
  });

  it('reads no translation key that no longer exists', () => {
    // `moviesWatched` was renamed to `titlesWatched` because the number counts
    // films AND series. A leftover reader would render an empty label, which is
    // the same silent failure as an invented figure.
    const directory = path.join(process.cwd(), 'components', 'admin');
    for (const file of readdirSync(directory).filter((name) => name.endsWith('.tsx'))) {
      const source = readCode(`components/admin/${file}`);
      assert.doesNotMatch(source, /t\.admin\.moviesWatched/, `${file} still reads the old key`);
    }
  });
});

describe('every label exists in both languages', () => {
  const fr = translations.fr as unknown as Record<string, Record<string, unknown>>;
  const en = translations.en as unknown as Record<string, Record<string, unknown>>;

  it('has the same key set in FR and EN, group by group', () => {
    // TYPE-CHECKING DOES NOT COVER THIS. `Translations` is derived from the FR
    // block, so a key added to FR and forgotten in EN compiles perfectly and
    // renders as an empty label for every English-speaking admin. The failure is
    // invisible in the language the developer reads.
    assert.deepEqual(Object.keys(fr).sort(), Object.keys(en).sort(), 'the two languages must define the same groups');

    for (const group of Object.keys(fr)) {
      assert.deepEqual(
        Object.keys(fr[group] ?? {}).sort(),
        Object.keys(en[group] ?? {}).sort(),
        `the "${group}" group has drifted between languages`,
      );
    }
  });

  it('carries the renamed and the new dashboard labels in both', () => {
    for (const [language, block] of [['fr', fr], ['en', en]] as const) {
      for (const key of ['titlesWatched', 'topTitles', 'manualCreditsExcluded', 'dashboardPermissionDenied', 'retry', 'statsUnavailable']) {
        assert.equal(typeof block.admin[key], 'string', `${language}.admin.${key} must exist`);
      }
      assert.ok(!('moviesWatched' in block.admin), `${language}.admin.moviesWatched must be gone`);
      // `topMovies` named films over a list the query does not restrict to films,
      // and on the real database all five rows are series.
      assert.ok(!('topMovies' in block.admin), `${language}.admin.topMovies must be gone`);
    }
  });

  it('leaves a placeholder in the credit note, so it cannot be printed unfilled', () => {
    assert.match(String(fr.admin.manualCreditsExcluded), /\{minutes\}/);
    assert.match(String(en.admin.manualCreditsExcluded), /\{minutes\}/);
  });
});
