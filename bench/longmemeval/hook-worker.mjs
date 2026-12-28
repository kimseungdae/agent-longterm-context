// 한 프로세스 안에서 bin/alc.mjs auto-recall 을 되풀이해 실행한다. 프로세스를 새로 시작하는 시간(PC 에 따라 0.1~1초)을 없앤다.
// 실행하는 코드는 훅과 같은 파일이다: 부를 때마다 bin/alc.mjs 를 새 주소(?n)로 불러와 처음부터 돈다. 질문은 표준 입력 대신 --prompt 로 준다.
// 쓰는 법: fork(이 파일, [판 폴더]) 뒤에 {home, bank, prompt, now} 를 보내면 {text, err, code, ms, cpu} 가 온다.
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve(process.argv[2]);
const url = pathToFileURL(path.join(root, 'bin/alc.mjs')).href;
let n = 0;
let text = '';
let err = '';
process.stdout.write = /** @type {any} */ ((/** @type {string} */ s) => { text += s; return true; });
process.stderr.write = /** @type {any} */ ((/** @type {string} */ s) => { err += s; return true; });
process.on('message', async (/** @type {any} */ m) => {
  text = '';
  err = '';
  process.env.ALC_HOME = m.home;
  process.env.ALC_NOW = m.now;
  process.argv = [process.execPath, 'alc.mjs', 'auto-recall', '--bank', m.bank, '--budget', '8000', '--prompt', m.prompt];
  const c0 = process.cpuUsage();
  const t0 = performance.now();
  // main() 은 끝날 때 process.exitCode 를 정한다. 그때가 한 번의 실행이 끝난 때다
  process.exitCode = undefined;
  await import(`${url}?${n++}`);
  while (process.exitCode === undefined) await new Promise((r) => { setImmediate(r); });
  const code = process.exitCode;
  process.exitCode = undefined;
  const ms = performance.now() - t0;
  const c = process.cpuUsage(c0);
  /** @type {any} */ (process).send({ text, err, code, ms, cpu: (c.user + c.system) / 1000 });
});
process.on('disconnect', () => process.exit(0));
