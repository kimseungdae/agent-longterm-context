// 오래갈 규칙·결정을 알리는 말 찾기(LLM·임베딩 없음). 자동 회상 훅이 이후 프롬프트에서 그 문장을 짚어 준다.
//
// 낱말은 특정 상황이 아니라 말버릇으로 고른다: 기한 없는 때("앞으로", "from now on"), 이미 정했다는 말("~기로 했다", "we agreed"),
// 우리 쪽의 습관을 한정하는 말("우리는 ~만", "we never"), 바뀐 것·정정, 기억해 달라는 부탁, 목표와 미결정.
// 놓치면 지금과 같고 잘못 짚으면 한 번뿐인 지시를 기록하게 만들 수 있으므로, 애매한 문장은 고르지 않는다.

/** 앞에서부터 보는 글자 수. 더 긴 글은 붙여 넣은 자료일 때가 많다 */
const SCAN_CHARS = 2000;
/** 이보다 짧은 문장은 다음 문장까지 인용한다 */
const SHORT_CUE = 20;
/** 이보다 긴 문장은 말이 아니라 붙여 넣은 글로 본다 */
const MAX_SENTENCE = 400;

/** 한 번뿐인 부탁, 지금만의 일 */
const ONE_OFF = /이번(?:만|에만|\s?한\s?번만|\s?것만|\s?건만|\s?답변?만)|한\s?번만|오늘(?:만|\s?하루)|지금만|잠깐|일단|우선은|임시로|\b(?:just|only) (?:this |for )?(?:once|now|today)\b|\bthis (?:once|one time|time only)\b|\bfor (?:this|the) (?:one|answer|time|moment)\b|\bfor (?:now|today)\b|\btemporar(?:y|ily)\b/i;
/** 남의 말, 가정 */
const NOT_OWN = /(?:다고|라고|냐고|자고)\s?(?:하더|하던|한다|했는데|들었|그러|주장)|다던데|라던데|상상|가정|만약|\b(?:suppose|imagine|hypothetical(?:ly)?|what if)\b|\b(?:claims?|claimed|says|said) (?:that |every |all )|\b(?:article|blog post|tutorial|colleague|friend)\b/i;

/** 스스로 충분한 말 @type {RegExp[]} */
const STRONG = [
  // 기한 없는 때
  /앞으로(?:는|도|\s)(?!\s?(?:할|해야|남은|진행할|어떻게|뭘|무엇))/, /(?:이제|지금|다음|오늘|이번\s?주|다음\s?주|다음\s?달)부터(?:는)?\s.*(?:해|하자|한다|써|쓰|바뀌|맡|둬|줘)/,
  /\bfrom (?:now|here) on\b|\bgoing forward\b|\bfrom today\b|\bas of (?:today|now|this)\b/i,
  // 이미 정했다
  /기로\s?(?:\S+\s){0,3}(?:했(?!던|나|었나|는지)|하자|정했|정하자|결정|합의|약속|되어|돼)/, /(?:걸로|것으로|으로|로|기를|다고)\s?(?:정했(?!던|나|는지)|정하자|결정했|확정했|합의했|통일했|통일하자|굳혔|통일해\s?(?:뒀|두었|놨)|맞춰\s?(?:뒀|두었|놨))/,
  /\bwe(?:'ve| have)? (?:all )?(?:just |already |finally )?(?:decided|agreed|settled|standardi[sz]ed)\b|\b(?:it's|it is|that's) (?:decided|settled)\b|\bnew rule\b|\bdecision:|\bi(?:'ve| have) decided\b/i,
  // 원칙이라는 말
  /(?:원칙|규칙|방침|철칙)(?:이야|이다|이니|이라서|이거든|입니다|이에요|이고|상\s)/, /\b(?:our|my|the|a|company|team|house|hard) (?:rule|policy|convention)\b(?: here)?(?: is|:| that| says)/i,
  // 되풀이되는 부탁: 어떤 때마다 어떻게 해 달라
  /(?:때는|때마다|때|면)\s.*(?:꼭|항상|언제나|반드시|무조건)\s.*(?:줘|둬|주세요|해라|하고)(?:[\s.,!]|$)/, /\b(?:whenever|every time|each time|when) (?:you|i) (?:give|show|write|send|answer|explain|reply|suggest|ask|review)\b.*,\s?(?:please |always |never |don't )?(?!i\b|what|how|do\b|is\b|can\b|would\b|it\b|and\b)\w+ /i,
  // 바뀜, 정정
  /이제(?:는)?\s.*(?:아니라|말고|대신|그만)/, /정정할게|정정합니다|잘못\s?(?:짚었|알려\s?줬|말했)|생각이\s?바뀌/,
  /\b(?:we|our)\b.*\bno longer\b|\bscratch (?:that|what)\b|\bchanged my mind\b|\bcorrection\b[,:]|\bi (?:gave|told) you the wrong\b/i,
  // 기억해 달라
  /기억해\s?(?:둬|줘|두|놔|주)|잊지\s?마/, /(?<!\b(?:i|to|can't|cannot|also|still|you|we) )\b(?:remember|keep in mind|don't forget)(?: this| that| these| them|:|,)/i,
  // 목표, 미결정
  /(?:목표|계획)(?:야|다|이다|입니다|예요)(?:[\s.,!]|$)/, /아직\s.*(?:결론|결정|정하지|못\s?정|안\s?정).*(?:안|못|없|않|했|이야|중)/,
  /\bour (?:goal|target|aim) is\b|\bwe(?:'re| are) aiming\b|\bwhat we're aiming\b|\b(?:haven't|have not|hasn't) (?:yet )?(?:decided|settled|agreed)\b|\bwe(?:'re| are) still undecided\b/i,
  // 짐작에 대한 답
  /짐작(?:한\s?대로|이\s?맞)|추측(?:이|은)?\s?(?:맞|틀)/, /\b(?:you guessed|your guess|that guess)(?: of yours)?(?: (?:is|was))? (?:right|wrong|correct)\b/i,
];
// 우리 쪽의 습관을 말하는 서술문: 한 번뿐인 지시는 대개 부탁("~해 줘")이고, 오래갈 규칙은 부탁에 곁들인 현재형 서술("우리는 ~만 써")이다.
/** 부탁, 묻는 말, 지난 일, 하려는 일, 고장: 습관이 아니다 */
const KO_NOT_HABIT = /(?:줘|줘요|주세요|주라|줄래|부탁\S*|봐|봐요|보자|하자|할까|할게|할께|려고|려는데|싶어|싶은데|싶다|바랍니다|마|마라|마세요|될까|인가|건가|는지|나요|까요|래요)[\s.,!~)]*$|(?:했|았|었|였|됐|갔|왔|렸|졌)(?:어|다|는데|지|네|음|습니다|어요|거든)?[\s.,!~)]*$|안\s?(?:되|돼|된|보이|나오|나와|열리)|못\s?(?:찾|하겠)|오류|에러|버그/;
const KO_US = /(?:^|[\s,(])(?:우리|저희)(?=[\s는가도]|\s?(?:팀|회사|쪽|제품|학교|가게|매장))/;
const KO_ME = /(?:^|[\s,(])(?:나는|난|나|저는|전|저|내가|제가)\s/;
/** 한정·되풀이 */
const KO_LIMIT = /(?:에만|까지만|으로만|로만|끼리만|만|[^\s]밖에)\s(?:\S+\s){0,2}\S*(?:해|써|쓰|잡|받|둬|두|열|나가|내려|다룹|줍|매겨|가|있|없|한다|합니다|해요|함|씀|됨)|(?:^|\s)(?:항상|언제나|늘|꼭|무조건|반드시|절대|전부|모두|매번|매일|매주|매달|매월|분기마다|\S+마다)\s|(?:^|\s)(?:안|못)\s?(?:쓰|써|받|넣|먹|잡|가|부르|씁|합|해)|지\s?않(?:아|는|고|습)|금지|고정|표준|방침|규정|(?:^|\s)룰|원칙/;
const KO_END = /(?:어|아|해|써|여|가|야|둬|봐서|다|요|음|함|임|됨|씀|거든|니까|서|이라|지만)[\s.,!~)]*$/;
/** 영어: 우리·나 + 단순 현재. 하려는 일, 느낌, 겪은 일의 동사는 뺀다 */
const EN_US = /(?:^|[,;:]\s|\b(?:and|but|so|because|since|where)\s|[)]\s?)\s*(?:(?:here|by the way|btw|note that|fyi),? )?we (?!(?:need|want|have|had|were|was|are|got|should|could|can|might|may|would|will|think|thought|hope|love|loved|like|liked|just|also|really|all|went|did|didn't|made|met|saw|spent|took|came|found|talked|discuss|know|see|look|plan|try|start|end|last|first|recently|both|still|haven't|hadn't|wouldn't|couldn't|weren't|wasn't|aren't|bought|ate|stayed|kept|left|ran|wrote|read|set|put|used|live)\b|\w+ed\b)[a-z']+\b|\bour (?:[\w'-]+ ){1,4}(?:only|never|always|must|can't|cannot|doesn't|don't|requires?|uses?|runs?|stays?|calls?|expects?|wants?|treats?|goes|go|has no|is that|is to|closes?|opens?|says|has to|have to)\b|\bwe(?:'re| are) (?:a|an|on|not) \b/i;
const EN_ME = /\bi (?:only|always|never) (?!thought|knew|realized|realised|heard|had|been|got|really|tried|saw|went|felt|feel|wanted|think|imagined|used to|have|love|enjoy|seem|find)[a-z]+\b|\bi (?:don't|do not|can't|cannot) (?:use|eat|drink|allow|accept|permit|take|stand|read|do|work|publish|ship|tolerate)\b|\bi prefer\b|\bi(?:'m| am) (?:allergic|colou?r-?blind|vegan|vegetarian|deaf|dyslexic)\b|\bi use an? \w+, so\b|\bi (?:do|write|keep|track|log) (?:all|every|everything)\b/i;
const EN_RULE = /\b(?:every|all|no|each|nobody|no one) (?:[\w-]+ ){0,4}(?:needs? (?:a|an|to|at)|must|(?:has|have) to(?! offer)|may (?:be|not)|can't|cannot|gets? an? |goes? (?:through|to|in)|stays?|expects?)\b|\bno exceptions\b|\bnot allowed\b|\b(?:our|the \w+'s) (?:[\w-]+ )?(?:style|standard|format|rule|policy|limit|budget cap)\b.* is\b|\bnone of our\b|\ball our\b.*\b(?:run|are|use|stay|go)\b|\bstuck (?:on|with)\b|\blocked (?:in|into|to)\b|\bi (?:don't|do not|never) allow\b/i;
const EN_NOT_HABIT = /^\s*(?:can|could|would|should|do|does|did|is|are|what|how|why|when|where|who|which)\b|\bwe (?:should|could)\b|\b(?:yesterday|last (?:night|week|month|year|weekend|summer)|trip|vacation)\b/i;
/** 우리 쪽의 습관을 말하는 서술문인가 @param {string} s */
function habit(s) {
  if (/[가-힣]/.test(s)) {
    return KO_FIXED.test(s) || s.split(KO_CLAUSE).some((c) => KO_END.test(c) && !KO_NOT_HABIT.test(c) && (KO_US.test(c) || (KO_ME.test(c) && KO_LIMIT.test(c)) || (KO_TOPIC.test(c) && KO_LIMIT_STRONG.test(c))));
  }
  return !EN_NOT_HABIT.test(s) && (EN_US.test(s) || EN_ME.test(s) || EN_RULE.test(s));
}
/** 화제("납품은") + 강한 한정 */
const KO_TOPIC = /\S(?:은|는|을|를)\s/;
const KO_LIMIT_STRONG = /(?:에만|까지만|으로만|로만|끼리만)\s|(?:^|\s)(?:항상|언제나|늘|무조건|절대|전부|매일|매주|매달|매월|\S+마다)\s|(?:^|\s)안\s?(?:쓰|써|받|넣|부르)/;
/** 부탁 앞에 붙은 까닭도 한 절로 본다("우리는 ~니까, ~해 줘") */
const KO_CLAUSE = /(?<=니까|라서|이라|어서|아서|거든|지만)[,\s]+|,\s+/;
/** 주어가 없어도 늘 그렇다는 뜻이 분명한 말 */
const KO_FIXED = /(?:고정|금지|표준|방침|규정|원칙|룰|조건)(?:이야|야|이다|다|임|입니다|이에요|예요|이라|라|이라서|라서|이니까|니까|이고|이거든)[\s.,!)]|(?:쓸|바꿀|늘릴|할|옮길)\s?(?:계획|생각|예정)(?:은|이|도)?\s?없/;
/** 언제나 그렇게 하라는 말: 주어가 없어도 고른다. "반드시"는 이번 작업의 지시에도 흔해서 뺀다 */
const ALWAYS = /(?:^|\s)(?:항상|언제나|무조건|절대로?)\s(?:\S+\s){0,9}\S*(?:해|줘|둬|보내|써|쓰자|하자|한다|된다|있다|하고|두고|쓰고|말고|있고|마|말\s?것|할\s?것)(?:[.,!\s]|$)/;

const mask = (/** @type {string} */ s) => ' '.repeat(s.length);
/** 줄 앞의 전달 머리말·목록 기호 */
const LEAD = /^\s*(?:[-*•]\s+|\d+[.)]\s+|#+\s+)?/;
/** 로그·코드·표·경로로 보이는 줄 */
const NOT_PROSE = /^\s*\S+\.\w{1,4}:\d+|^\s*(?:>|\||\$ |[+@]{2}|\/\/|\/\*|<\/?\w|[{}[\]]|\d{1,4}[-:/.]\d{1,2}[-:/.]\d{1,2}|\[?(?:ERROR|WARN|INFO|DEBUG|TRACE)\b|at\s+\S+\s?\(|(?:import|export|const|let|var|function|def|class|return|SELECT|FROM|RUN|CMD)\s)|[;{]\s*$/;

/**
 * 찾는 대상에서 빼는 글을 같은 길이의 빈칸으로 바꾼다(위치를 그대로 두어 원문을 인용한다).
 * @param {string} text
 */
function prose(text) {
  let s = text.replace(/(```|~~~)[\s\S]*?(?:\1|$)/g, (m) => m.replace(/[^\n]/g, ' '));
  s = s.replace(/<([a-z][\w-]*)(?:\s[^<>]*)?>[\s\S]*?<\/\1>/gi, (m) => m.replace(/[^\n]/g, ' '));
  s = s.replace(/https?:\/\/[^\s<>]+/g, mask);
  s = s.replace(/"[^"\n]{1,600}"|“[^”\n]{1,600}”|‘[^’\n]{8,600}’|「[^」\n]{1,600}」|(?<![\p{L}\p{N}])'[^'\n]{8,600}'(?![a-z])/gu, mask);
  return s.split('\n').map((l) => (NOT_PROSE.test(l) ? mask(l) : l)).join('\n');
}

/** @param {string} s 가려진 문장 */
function lasting(s) {
  if (ONE_OFF.test(s) || NOT_OWN.test(s)) return false;
  return STRONG.some((re) => re.test(s)) || habit(s) || ALWAYS.test(s);
}

/**
 * 오래갈 규칙·결정을 알리는 첫 문장(원문 그대로, 앞뒤 공백만 지움). 없으면 null.
 * @param {string} text @returns {string|null}
 */
export function lastingCue(text) {
  const raw = text.slice(0, SCAN_CHARS);
  const p = prose(raw);
  // 마침표가 낱말 사이에 있으면(3.9, a.b) 문장 끝이 아니다
  const all = [...p.matchAll(/[^\n.!?。]+(?:[.!?。](?!\s|$)[^\n.!?。]*)*[.!?。]*/g)];
  const i = all.findIndex(([x]) => x.length <= MAX_SENTENCE && !/\?\s*$/.test(x) && lasting(x));
  if (i < 0) return null;
  const from = all[i].index + all[i][0].search(/\S/);
  let to = all[i].index + all[i][0].length;
  // "정정할게." 처럼 짧은 말은 내용이 다음 문장에 있다
  const next = all[i + 1];
  if (to - from < SHORT_CUE && next && !raw.slice(to, next.index).includes('\n')) to = next.index + next[0].length;
  return raw.slice(from, to).replace(LEAD, '').trim();
}
