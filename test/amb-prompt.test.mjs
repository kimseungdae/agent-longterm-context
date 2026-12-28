import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { loadAmbPrompt } from '../bench/longmemeval/amb-prompt.mjs';

// Invented source files with the same structure as the real ones. No network.
const DATASET = `class Sample:
    def build_rag_prompt(self, query: str, context: str) -> str:
        ctx = context
        return f"""Invented prompt.
Q={query}
D={formatted_date}
C={ctx}
Q again={query}
"""

    def other(self):
        return f"""not this one {query}"""
`;
const MODE = `_OPEN_SCHEMA = Schema(
    properties={
        "reasoning": {"type": "string", "description": "Invented notes to arrive somewhere."},
        "answer":    {"type": "string", "description": "Invented reply to the tester. Otherwise stay quiet."},
    },
)

_MCQ_SCHEMA = Schema(
    properties={
        "reasoning": {"type": "string", "description": "Wrong schema."},
    },
)
`;
const source = (url, text) => ({ url, sha256: createHash('sha256').update(text).digest('hex') });
const sources = { dataset: source('https://example.invalid/dataset.py', DATASET), mode: source('https://example.invalid/mode.py', MODE) };
const files = { [sources.dataset.url]: DATASET, [sources.mode.url]: MODE };
const fetchFake = async (url) => new Response(files[url]);

test('AMB prompt: every placeholder is filled in one pass and inserted text is left alone', async () => {
  const { ragPrompt } = await loadAmbPrompt({ fetch: fetchFake, sources });
  assert.equal(ragPrompt('why?', 'plain', '2023-05-30'), 'Invented prompt.\nQ=why?\nD=2023-05-30\nC=plain\nQ again=why?\n');
  const context = "$& $1 $$ $` $' {query} {ctx} {formatted_date}";
  assert.equal(ragPrompt('{ctx} $&', context, 'day'), `Invented prompt.\nQ={ctx} $&\nD=day\nC=${context}\nQ again={ctx} $&\n`);
});

test('AMB prompt: the schema and the JSON instruction come from the downloaded descriptions', async () => {
  const { schema, jsonInstruction } = await loadAmbPrompt({ fetch: fetchFake, sources });
  assert.deepEqual(JSON.parse(schema), {
    type: 'object',
    properties: {
      reasoning: { type: 'string', description: 'Invented notes to arrive somewhere.' },
      answer: { type: 'string', description: 'Invented reply to the tester. Otherwise stay quiet.' },
    },
    required: ['reasoning', 'answer'],
  });
  assert.equal(jsonInstruction, 'Reply with only a JSON object with two string fields, "reasoning" (invented notes) and "answer" (invented reply; otherwise stay quiet). No other text.');
});

test('AMB prompt: a file with another SHA-256 is refused', async () => {
  for (const changed of Object.keys(files)) {
    const fetch = async (url) => new Response(url === changed ? `${files[url]}\n` : files[url]);
    await assert.rejects(loadAmbPrompt({ fetch, sources }), (e) => e.message.includes(changed) && /SHA-256/.test(e.message) && /no model was called/.test(e.message));
  }
});

test('AMB prompt: a failed download names the address and the reason', async () => {
  const offline = async () => { throw new TypeError('fetch failed', { cause: new Error('getaddrinfo ENOTFOUND') }); };
  await assert.rejects(loadAmbPrompt({ fetch: offline, sources }), /example\.invalid.*fetch failed: getaddrinfo ENOTFOUND.*internet connection is required/);
  const missing = async () => new Response('', { status: 404 });
  await assert.rejects(loadAmbPrompt({ fetch: missing, sources }), /example\.invalid.*HTTP 404/);
});
