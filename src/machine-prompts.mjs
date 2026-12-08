/**
 * 사용자 발화로 취급하지 않는 확인된 기계 프롬프트 접두사.
 * Orca 는 대화 제목·브랜치 이름을 짓거나, 재시작 뒤 작업을 잇거나, 작업자에게 지시를 보낼 때 사람 대신 프롬프트를 보낸다.
 * 실측(2026-12-08, 사용자 발화 450개): 이 글들이 사용자 발화 글자의 약 27%였다.
 */
const MACHINE_PROMPT_PREFIXES = [
  '<task-notification>',
  "Name this chat from the user's first request",
  'Generate a short git branch name',
  'Orca restarted.',
  'You are working inside Orca',
];

/** @param {string} text */
export function isMachinePrompt(text) {
  const t = text.trim();
  return MACHINE_PROMPT_PREFIXES.some((p) => t.startsWith(p));
}
