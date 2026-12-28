// The Agent Memory Benchmark's LongMemEval answer prompt and answer schema, downloaded when a comparison runs.
//
// AMB (github.com/hindsightai/agent-memory-benchmark) has no license, so its text is not kept in this repository.
// Both source files are fetched from one fixed commit and must match the SHA-256 recorded here, so the prompt stays
// the one behind the published results. The text lives in memory only and is never written to disk.

import { createHash } from 'node:crypto';

const BASE = 'https://raw.githubusercontent.com/hindsightai/agent-memory-benchmark/8e44b88173ed4d88868a11f1ae3567b9b9c7747e/src/memory_bench';

export const AMB_SOURCES = {
  dataset: { url: `${BASE}/dataset/longmemeval.py`, sha256: 'afaf3d380b546744eb0dc439baf7a2d7eeefec06a5e3e1c623c2968c806d56fd' },
  mode: { url: `${BASE}/modes/rag.py`, sha256: 'eb147bdca6996c1bf32c23fec9a8f849d5f7ae073868f47be6e963a4d81b7ae4' },
};

async function download({ url, sha256 }, fetchFile) {
  let bytes;
  try {
    const res = await fetchFile(url, { signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    bytes = Buffer.from(await res.arrayBuffer());
  } catch (e) {
    const reason = [e.message, e.cause?.message].filter(Boolean).join(': ');
    throw new Error(`could not download the AMB prompt from ${url} (${reason}). An internet connection is required; no model was called.`, { cause: e });
  }
  const actual = createHash('sha256').update(bytes).digest('hex');
  if (actual !== sha256) throw new Error(`${url} is not the expected file (SHA-256 ${actual}, expected ${sha256}); no model was called.`);
  return bytes.toString('utf8');
}

function extract(text, pattern, what, url) {
  const m = text.match(pattern);
  if (!m) throw new Error(`${what} not found in ${url}; no model was called.`);
  return m[1];
}

const lowerFirst = (s) => s[0].toLowerCase() + s.slice(1);

/**
 * Download AMB's answer prompt.
 * ragPrompt(query, context, date): the filled prompt. schema: AMB's {reasoning, answer} JSON schema, as a string.
 * jsonInstruction: the same two fields asked for in words, for a reader without structured output.
 */
export async function loadAmbPrompt({ fetch: fetchFile = globalThis.fetch, sources = AMB_SOURCES } = {}) {
  const [dataset, mode] = await Promise.all([download(sources.dataset, fetchFile), download(sources.mode, fetchFile)]);
  const template = extract(dataset, /def build_rag_prompt\([\s\S]*?return f"""([\s\S]*?)"""/, 'build_rag_prompt', sources.dataset.url);
  const field = (name) => extract(mode, new RegExp(`_OPEN_SCHEMA = [\\s\\S]*?"${name}":\\s*\\{[^}]*"description": "([^"]*)"`), `the ${name} description`, sources.mode.url);
  const reasoning = field('reasoning');
  const answer = field('answer');
  const [final, missing] = answer.split('. ');

  return {
    // One pass with a replacer function: placeholders and "$&" inside the context are left alone.
    ragPrompt: (query, ctx, date) => {
      const values = { query, ctx, formatted_date: date };
      return template.replace(/\{(query|ctx|formatted_date)\}/g, (_, name) => values[name]);
    },
    schema: JSON.stringify({
      type: 'object',
      properties: {
        reasoning: { type: 'string', description: reasoning },
        answer: { type: 'string', description: answer },
      },
      required: ['reasoning', 'answer'],
    }),
    jsonInstruction: 'Reply with only a JSON object with two string fields, '
      + `"reasoning" (${lowerFirst(reasoning).split(' to arrive')[0]}) and `
      + `"answer" (${lowerFirst(final).split(' to the')[0]}; ${lowerFirst(missing).replace(/\.$/, '')}). No other text.`,
  };
}
