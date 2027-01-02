import assert from 'node:assert/strict';
import test from 'node:test';

import { readFiles, readSiteFiles } from '../../lib/accessibility/repo.mts';

/** The files that query or write to Supabase, in scope of the M23.04
 *  SQL injection protection audit. */
const DATABASE_FILES = readFiles([
  'src/lib/knowledge/retrieval.ts',
  'src/lib/knowledge/ingestion.ts',
  'src/lib/knowledge/storage.ts',
  'src/lib/supabase.ts',
  'src/lib/ai/orchestration.ts',
]);

/** Every source file of the site, scanned for raw SQL construction. */
const SOURCE_FILES = readSiteFiles(['.ts', '.tsx']);

/** SQL keywords that begin a statement. */
const SQL_STATEMENT_KEYWORDS = [
  'SELECT',
  'INSERT',
  'UPDATE',
  'DELETE',
  'DROP',
  'CREATE',
  'ALTER',
  'TRUNCATE',
  'EXECUTE',
];

/** Returns true when a line builds a SQL statement from a template literal
 *  or from string concatenation, which is the shape a SQL injection takes.
 *
 *  Keywords are matched on word boundaries so that an identifier such as
 *  `isSelected` (which contains "SELECT") is not flagged. */
function buildsRawSQL(line: string): boolean {
  const upper = line.toUpperCase();
  const hasKeyword = SQL_STATEMENT_KEYWORDS.some((keyword) =>
    new RegExp(`\\b${keyword}\\b`).test(upper)
  );
  if (!hasKeyword) return false;
  // A template literal interpolation or a concatenation that puts a value
  // into the SQL text.
  return line.includes('${') || line.includes("' + ") || line.includes(' + ');
}

test('no source file builds a SQL string from interpolated input', () => {
  for (const file of SOURCE_FILES) {
    const lines = file.source.split('\n');
    for (const line of lines) {
      // Skip comments so that a keyword inside a comment is not flagged.
      const trimmed = line.trimStart();
      if (trimmed.startsWith('//') || trimmed.startsWith('*')) continue;
      assert.ok(
        !buildsRawSQL(line),
        `${file.file} builds raw SQL from interpolated input: ${line.trim()}`
      );
    }
  }
});

test('all Supabase queries use the parameterised client API', () => {
  for (const file of DATABASE_FILES) {
    const source = file.source;
    assert.ok(
      !/from\(['"][^'"]*['"]\)\.select\([^)]*['"]\s*\+\s*/.test(source),
      `${file.file} concatenates input into a select`
    );
    assert.ok(
      !source.includes("' + "),
      `${file.file} builds a query with string concatenation`
    );
  }
});

test('the retrieval RPC call passes parameters, not interpolated SQL', () => {
  const retrieval = DATABASE_FILES.find((file) =>
    file.file.endsWith('knowledge/retrieval.ts')
  );
  assert.ok(retrieval, 'knowledge/retrieval.ts is read');
  const source = retrieval!.source;
  // The match_knowledge_chunks call hands an object of typed parameters to
  // rpc(); it never builds a SQL string.
  assert.ok(
    source.includes("target.rpc(MATCH_FUNCTION, {"),
    'retrieval calls rpc with the match_knowledge_chunks function'
  );
  assert.ok(
    source.includes('query_embedding: embedding'),
    'retrieval passes the embedding as a parameter'
  );
  assert.ok(
    source.includes('match_count: limit'),
    'retrieval passes the limit as a parameter'
  );
  assert.ok(
    source.includes('match_threshold: minSimilarity'),
    'retrieval passes the threshold as a parameter'
  );
  assert.ok(
    source.includes('allowed_classifications: classifications'),
    'retrieval passes the classifications as a parameter'
  );
  assert.ok(
    !/rpc\([^,]*,\s*['"]\s*SELECT/.test(source),
    'retrieval does not pass a SQL string to rpc'
  );
});

test('no file calls rpc with a raw SQL string as the first argument', () => {
  for (const file of SOURCE_FILES) {
    const source = file.source;
    for (const line of source.split('\n')) {
      const trimmed = line.trimStart();
      if (trimmed.startsWith('//') || trimmed.startsWith('*')) continue;
      assert.ok(
        !/\.rpc\(['"][^'"]*['"]\s*,\s*['"]\s*(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|TRUNCATE|EXECUTE)/i.test(
          line
        ),
        `${file.file} calls rpc with a raw SQL string`
      );
    }
  }
});

test('visitor input never reaches the database', () => {
  // The retrieval service (the only place visitor text reaches the database)
  // embeds the question and passes the embedding as a typed parameter; the
  // question text itself is never written to Supabase.
  const retrieval = DATABASE_FILES.find((file) =>
    file.file.endsWith('knowledge/retrieval.ts')
  );
  assert.ok(retrieval, 'knowledge/retrieval.ts is read');
  assert.ok(
    !retrieval!.source.includes('.from('),
    'retrieval never inserts or updates visitor text in Supabase'
  );
  // The ingestion pipeline writes only version-controlled data files.
  const ingestion = DATABASE_FILES.find((file) =>
    file.file.endsWith('knowledge/ingestion.ts')
  );
  assert.ok(ingestion, 'knowledge/ingestion.ts is read');
  assert.ok(
    ingestion!.source.includes('src/data/'),
    'ingestion builds documents from version-controlled data files'
  );
});
