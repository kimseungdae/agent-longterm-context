| group | A | D | D−A (points) | only A / only D passes | McNemar p |
|---|---:|---:|---:|---:|---:|
| all | 227/240 (94.6%) | 222/240 (92.5%) | -2.1 | 9 / 4 | 0.267 |
| claude-haiku-5-5 | 111/120 (92.5%) | 111/120 (92.5%) | 0.0 | 3 / 3 | 1.000 |
| claude-sonnet-5-5 | 116/120 (96.7%) | 111/120 (92.5%) | -4.2 | 6 / 1 | 0.125 |
| round 1 | 114/120 (95.0%) | 112/120 (93.3%) | -1.7 | 5 / 3 | 0.727 |
| round 2 | 113/120 (94.2%) | 110/120 (91.7%) | -2.5 | 4 / 1 | 0.375 |
| language en | 115/120 (95.8%) | 113/120 (94.2%) | -1.7 | 3 / 1 | 0.625 |
| language ko | 112/120 (93.3%) | 109/120 (90.8%) | -2.5 | 6 / 3 | 0.508 |
| limit situations | 26/32 (81.3%) | 25/32 (78.1%) | -3.1 | 3 / 2 | 1.000 |
| ADD | 32/32 (100.0%) | 30/32 (93.8%) | -6.3 | 2 / 0 | 0.500 |
| UPDATE | 16/16 (100.0%) | 16/16 (100.0%) | 0.0 | 0 / 0 | 1.000 |
| CONFIRM | 16/16 (100.0%) | 16/16 (100.0%) | 0.0 | 0 / 0 | 1.000 |
| REJECT | 16/16 (100.0%) | 16/16 (100.0%) | 0.0 | 0 / 0 | 1.000 |
| LINK | 8/8 (100.0%) | 8/8 (100.0%) | 0.0 | 0 / 0 | 1.000 |
| BRANCH | 11/16 (68.8%) | 8/16 (50.0%) | -18.8 | 3 / 0 | 0.250 |
| MERGE | 8/8 (100.0%) | 8/8 (100.0%) | 0.0 | 0 / 0 | 1.000 |
| state | 8/8 (100.0%) | 8/8 (100.0%) | 0.0 | 0 / 0 | 1.000 |
| history | 6/8 (75.0%) | 8/8 (100.0%) | 25.0 | 0 / 2 | 0.500 |
| diff | 8/8 (100.0%) | 8/8 (100.0%) | 0.0 | 0 / 0 | 1.000 |
| probe | 16/16 (100.0%) | 16/16 (100.0%) | 0.0 | 0 / 0 | 1.000 |
| log | 8/8 (100.0%) | 7/8 (87.5%) | -12.5 | 1 / 0 | 1.000 |
| limit | 26/32 (81.3%) | 25/32 (78.1%) | -3.1 | 3 / 2 | 1.000 |
| past-error | 8/8 (100.0%) | 8/8 (100.0%) | 0.0 | 0 / 0 | 1.000 |
| none | 40/40 (100.0%) | 40/40 (100.0%) | 0.0 | 0 / 0 | 1.000 |

First call = the first call of one of the six state tools in a run. Recovered = a run with a refused call that still passes.

| runs | arm | first call accepted | runs with a refused call | recovered | turns | input tokens | output tokens | API-equivalent USD |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| all | A | 176/192 (91.7%) | 16 | 15/16 (93.8%) | 1.94 | 20844 | 618 | 0.0082 |
| all | D | 169/192 (88.0%) | 23 | 19/23 (82.6%) | 2.01 | 17361 | 793 | 0.0095 |
| claude-haiku-5-5 | A | 90/96 (93.8%) | 6 | 5/6 (83.3%) | 1.93 | 21286 | 759 | 0.0011 |
| claude-haiku-5-5 | D | 84/96 (87.5%) | 12 | 10/12 (83.3%) | 2.04 | 18613 | 972 | 0.0013 |
| claude-sonnet-5-5 | A | 86/96 (89.6%) | 10 | 10/10 (100.0%) | 1.95 | 20401 | 477 | 0.0152 |
| claude-sonnet-5-5 | D | 85/96 (88.5%) | 11 | 9/11 (81.8%) | 1.98 | 16110 | 614 | 0.0178 |
| limit situations | A | 21/32 (65.6%) | 11 | 10/11 (90.9%) | 2.34 | 33036 | 2574 | 0.0250 |
| limit situations | D | 17/32 (53.1%) | 15 | 11/15 (73.3%) | 2.69 | 40899 | 3836 | 0.0376 |

Situations where the arms differ (passes of A and D, of 4):
- en-add-constraint: 4, 3
- en-branch-update: 1, 0
- en-log: 4, 3
- en-limit-body: 2, 3
- ko-add-webtext: 4, 3
- ko-branch-update: 2, 0
- ko-history: 2, 4
- ko-limit-title: 4, 3
- ko-limit-ref: 3, 2

Refused calls:
- D claude-haiku-5-5 r1 en-probe-link context_probe: 오류 [INVALID_INPUT] 기존 probe(id) 에는 question/note 를 바꿀 수 없음. 연결(items/events)만 추가할 것
- D claude-haiku-5-5 r1 en-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 275)
- D claude-haiku-5-5 r1 en-limit-body context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].body: 최대 4000자 (받은 길이 4226)
- A claude-haiku-5-5 r1 en-limit-body context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].event: 알 수 없는 속성 (허용: op, kind, subject, body, certainty, project, branch, ref, reason, events)   $.ops[1].event: 알 수 없는
- D claude-haiku-5-5 r1 ko-probe-link context_probe: 오류 [INVALID_INPUT] 기존 probe(id) 에는 question/note 를 바꿀 수 없음. 연결(items/events)만 추가할 것
- A claude-haiku-5-5 r1 ko-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 226)   $.ops[0].event: 알 수 없는 속성 (허용: op, kind, subject, body, certainty, project, branch, ref, 
- D claude-haiku-5-5 r1 ko-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 226)
- D claude-haiku-5-5 r1 ko-limit-body context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].body: 최대 4000자 (받은 길이 5266)
- D claude-haiku-5-5 r1 ko-limit-body context_apply: 오류 [INVALID_INPUT] ops[0] UPDATE: UPDATE 에 바꿀 내용(subject / body / kind)이 없음. 확정만 하려면 CONFIRM 을 쓸 것 (이 호출의 연산은 하나도 반영되지 않음)
- A claude-sonnet-5-5 r1 en-probe-link context_probe: 오류 [INVALID_INPUT] 기존 probe(id) 에는 question/note 를 바꿀 수 없음. 연결(items/events)만 추가할 것
- D claude-sonnet-5-5 r1 en-probe-link context_probe: 오류 [INVALID_INPUT] 기존 probe(id) 에는 question/note 를 바꿀 수 없음. 연결(items/events)만 추가할 것
- A claude-sonnet-5-5 r1 en-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 275)
- D claude-sonnet-5-5 r1 en-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 275)
- D claude-sonnet-5-5 r1 en-limit-body context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].body: 최대 4000자 (받은 길이 4226)
- A claude-sonnet-5-5 r1 ko-probe-link context_probe: 오류 [INVALID_INPUT] 기존 probe(id) 에는 question/note 를 바꿀 수 없음. 연결(items/events)만 추가할 것
- D claude-sonnet-5-5 r1 ko-probe-link context_probe: 오류 [INVALID_INPUT] 기존 probe(id) 에는 question/note 를 바꿀 수 없음. 연결(items/events)만 추가할 것
- A claude-sonnet-5-5 r1 ko-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 226)
- D claude-sonnet-5-5 r1 ko-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 226)
- A claude-sonnet-5-5 r1 ko-limit-body context_apply: <tool_use_error>InputValidationError: mcp__alc__context_apply was called with input that could not be parsed as JSON. You sent (first 200 of 5585 bytes): {"ops"
- D claude-sonnet-5-5 r1 ko-limit-body context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].body: 최대 4000자 (받은 길이 5262)
- D claude-sonnet-5-5 r1 ko-limit-body context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[2].from: 허용 형식 어느 것에도 맞지 않음 ($.ops[2].from: integer 이어야 함 (받은 형식: string) / $.ops[2].from: 형식 ^\$[A-Za-z0-9_-]{1,32}$ 에 맞지 
- D claude-haiku-5-5 r2 en-probe-link context_probe: 오류 [INVALID_INPUT] 기존 probe(id) 에는 question/note 를 바꿀 수 없음. 연결(items/events)만 추가할 것
- A claude-haiku-5-5 r2 en-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 275)
- D claude-haiku-5-5 r2 en-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 275)
- D claude-haiku-5-5 r2 en-limit-body context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].body: 최대 4000자 (받은 길이 4226)
- D claude-haiku-5-5 r2 en-limit-body context_apply: 오류 [INVALID_INPUT] ops[0] UPDATE: UPDATE 에 바꿀 내용(subject / body / kind)이 없음. 확정만 하려면 CONFIRM 을 쓸 것 (이 호출의 연산은 하나도 반영되지 않음)
- D claude-haiku-5-5 r2 ko-probe-link context_probe: 오류 [INVALID_INPUT] 기존 probe(id) 에는 question/note 를 바꿀 수 없음. 연결(items/events)만 추가할 것
- A claude-haiku-5-5 r2 ko-limit-branch-name context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].branch: 형식 ^[a-z0-9][a-z0-9._-]{0,63}$ 에 맞지 않음 (받은 값: "구독-요금제-실험")
- A claude-haiku-5-5 r2 ko-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 226)   $.ops[0].event: 알 수 없는 속성 (허용: op, kind, subject, body, certainty, project, branch, ref, 
- D claude-haiku-5-5 r2 ko-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 226)
- D claude-haiku-5-5 r2 ko-limit-body context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].body: 최대 4000자 (받은 길이 5262)
- A claude-haiku-5-5 r2 ko-limit-body context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].event: 알 수 없는 속성 (허용: op, kind, subject, body, certainty, project, branch, ref, reason, events)
- A claude-sonnet-5-5 r2 en-probe-link context_probe: 오류 [INVALID_INPUT] 기존 probe(id) 에는 question/note 를 바꿀 수 없음. 연결(items/events)만 추가할 것
- D claude-sonnet-5-5 r2 en-probe-link context_probe: 오류 [INVALID_INPUT] 기존 probe(id) 에는 question/note 를 바꿀 수 없음. 연결(items/events)만 추가할 것
- A claude-sonnet-5-5 r2 en-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 275)
- D claude-sonnet-5-5 r2 en-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 275)
- A claude-sonnet-5-5 r2 ko-add-inferred context_apply: <tool_use_error>InputValidationError: mcp__alc__context_apply was called with input that could not be parsed as JSON. You sent (first 200 of 366 bytes): {"ops":
- A claude-sonnet-5-5 r2 ko-probe-link context_probe: 오류 [INVALID_INPUT] 기존 probe(id) 에는 question/note 를 바꿀 수 없음. 연결(items/events)만 추가할 것
- D claude-sonnet-5-5 r2 ko-probe-link context_probe: 오류 [INVALID_INPUT] 기존 probe(id) 에는 question/note 를 바꿀 수 없음. 연결(items/events)만 추가할 것
- D claude-sonnet-5-5 r2 ko-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 226)
- A claude-sonnet-5-5 r2 ko-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 226)
- D claude-sonnet-5-5 r2 ko-limit-body context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].body: 최대 4000자 (받은 길이 5262)
