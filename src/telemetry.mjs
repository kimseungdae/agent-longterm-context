// 계측: config.json 의 "telemetry": true 또는 ALC_TELEMETRY=on 일 때만 <home>/logs/<name>.jsonl 에 한 줄씩 덧붙인다.
// 질의 원문은 남기지 않는다(개수·시간만). 계측이 실패해도 회상·도구 결과에는 영향이 없다.

import fs from 'node:fs';

/** @param {{home: string, config: {telemetry: boolean}}} ctx @param {string} name @param {object} rec */
export function telemetry({ home, config }, name, rec) {
  if (!config.telemetry && process.env.ALC_TELEMETRY !== 'on') return;
  try {
    const dir = `${home}/logs`;
    fs.mkdirSync(dir, { recursive: true });
    fs.appendFileSync(`${dir}/${name}.jsonl`, `${JSON.stringify({ ts: new Date().toISOString(), ...rec })}\n`);
  } catch {
    // 계측 실패는 결과에 영향을 주지 않는다
  }
}
