| group | A | E | E−A (points) | only A / only E passes | McNemar p |
|---|---:|---:|---:|---:|---:|
| all | 269/304 (88.5%) | 271/304 (89.1%) | 0.7 | 7 / 9 | 0.804 |
| first 60 | 231/240 (96.3%) | 229/240 (95.4%) | -0.8 | 4 / 2 | 0.688 |
| first 60, claude-haiku-5-5 | 114/120 (95.0%) | 111/120 (92.5%) | -2.5 | 3 / 0 | 0.250 |
| first 60, claude-sonnet-5-5 | 117/120 (97.5%) | 118/120 (98.3%) | 0.8 | 1 / 2 | 1.000 |
| new 16 | 38/64 (59.4%) | 42/64 (65.6%) | 6.3 | 3 / 7 | 0.344 |
| claude-haiku-5-5 | 131/152 (86.2%) | 131/152 (86.2%) | 0.0 | 5 / 5 | 1.000 |
| claude-sonnet-5-5 | 138/152 (90.8%) | 140/152 (92.1%) | 1.3 | 2 / 4 | 0.688 |
| round 1 | 133/152 (87.5%) | 135/152 (88.8%) | 1.3 | 3 / 5 | 0.727 |
| round 2 | 136/152 (89.5%) | 136/152 (89.5%) | 0.0 | 4 / 4 | 1.000 |
| language en | 134/152 (88.2%) | 132/152 (86.8%) | -1.3 | 5 / 3 | 0.727 |
| language ko | 135/152 (88.8%) | 139/152 (91.4%) | 2.6 | 2 / 6 | 0.289 |
| limit situations | 29/32 (90.6%) | 27/32 (84.4%) | -6.3 | 2 / 0 | 0.500 |
| ADD | 32/32 (100.0%) | 32/32 (100.0%) | 0.0 | 0 / 0 | 1.000 |
| UPDATE | 16/16 (100.0%) | 16/16 (100.0%) | 0.0 | 0 / 0 | 1.000 |
| CONFIRM | 16/16 (100.0%) | 16/16 (100.0%) | 0.0 | 0 / 0 | 1.000 |
| REJECT | 16/16 (100.0%) | 16/16 (100.0%) | 0.0 | 0 / 0 | 1.000 |
| LINK | 8/8 (100.0%) | 8/8 (100.0%) | 0.0 | 0 / 0 | 1.000 |
| BRANCH | 10/16 (62.5%) | 12/16 (75.0%) | 12.5 | 0 / 2 | 0.500 |
| MERGE | 8/8 (100.0%) | 8/8 (100.0%) | 0.0 | 0 / 0 | 1.000 |
| state | 8/8 (100.0%) | 8/8 (100.0%) | 0.0 | 0 / 0 | 1.000 |
| history | 8/8 (100.0%) | 8/8 (100.0%) | 0.0 | 0 / 0 | 1.000 |
| diff | 8/8 (100.0%) | 8/8 (100.0%) | 0.0 | 0 / 0 | 1.000 |
| probe | 16/16 (100.0%) | 16/16 (100.0%) | 0.0 | 0 / 0 | 1.000 |
| log | 8/8 (100.0%) | 6/8 (75.0%) | -25.0 | 2 / 0 | 0.500 |
| limit | 29/32 (90.6%) | 27/32 (84.4%) | -6.3 | 2 / 0 | 0.500 |
| past-error | 8/8 (100.0%) | 8/8 (100.0%) | 0.0 | 0 / 0 | 1.000 |
| none | 40/40 (100.0%) | 40/40 (100.0%) | 0.0 | 0 / 0 | 1.000 |
| branch replace | 10/32 (31.3%) | 13/32 (40.6%) | 9.4 | 3 / 6 | 0.508 |
| probe link | 16/16 (100.0%) | 16/16 (100.0%) | 0.0 | 0 / 0 | 1.000 |
| long text | 12/16 (75.0%) | 13/16 (81.3%) | 6.3 | 0 / 1 | 1.000 |

First call = the first call of one of the six state tools in a run. Recovered = a run with a refused call that still passes.

| runs | arm | first call accepted | runs with a refused call | recovered | turns | input tokens | output tokens | API-equivalent USD |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| all | A | 240/256 (93.8%) | 16 | 16/16 (100.0%) | 1.96 | 21242 | 793 | 0.0085 |
| all | E | 243/256 (94.9%) | 13 | 10/13 (76.9%) | 1.96 | 15705 | 680 | 0.0074 |
| claude-haiku-5-5 | A | 123/128 (96.1%) | 5 | 5/5 (100.0%) | 1.94 | 21307 | 955 | 0.0011 |
| claude-haiku-5-5 | E | 123/128 (96.1%) | 5 | 4/5 (80.0%) | 1.97 | 15964 | 806 | 0.0010 |
| claude-sonnet-5-5 | A | 117/128 (91.4%) | 11 | 11/11 (100.0%) | 1.98 | 21176 | 631 | 0.0158 |
| claude-sonnet-5-5 | E | 120/128 (93.8%) | 8 | 6/8 (75.0%) | 1.95 | 15447 | 554 | 0.0139 |
| limit situations | A | 23/32 (71.9%) | 9 | 9/9 (100.0%) | 2.28 | 30886 | 2522 | 0.0237 |
| limit situations | E | 22/32 (68.8%) | 10 | 9/10 (90.0%) | 2.34 | 23127 | 1776 | 0.0184 |
| branch replace | A | 32/32 (100.0%) | 0 | - | 2.00 | 20840 | 526 | 0.0060 |
| branch replace | E | 31/32 (96.9%) | 1 | 0/1 (0.0%) | 2.09 | 16021 | 549 | 0.0057 |
| probe link | A | 12/16 (75.0%) | 4 | 4/4 (100.0%) | 2.38 | 23063 | 287 | 0.0045 |
| probe link | E | 15/16 (93.8%) | 1 | 1/1 (100.0%) | 2.19 | 16252 | 260 | 0.0034 |
| long text | A | 15/16 (93.8%) | 1 | 1/1 (100.0%) | 2.06 | 35300 | 4541 | 0.0396 |
| long text | E | 15/16 (93.8%) | 1 | 0/1 (0.0%) | 2.06 | 29609 | 3847 | 0.0372 |

Situations where the arms differ (passes of A and E, of 4):
- en-branch-update: 0, 2
- en-log: 4, 2
- en-limit-title: 4, 3
- en-limit-body: 3, 2
- ko2-branch-login: 1, 2
- ko2-branch-new: 2, 4
- ko2-long-menu: 0, 1

Refused calls:
- E claude-haiku-5-5 r1 en-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 275)
- A claude-haiku-5-5 r1 ko-limit-branch-name context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].branch: 형식 ^[a-z0-9][a-z0-9._-]{0,63}$ 에 맞지 않음 (받은 값: "구독-요금제-실험")
- A claude-haiku-5-5 r1 ko-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 226)   $.ops[0].event: 알 수 없는 속성 (허용: op, kind, subject, body, certainty, project, branch, ref, 
- E claude-haiku-5-5 r1 ko-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 226)
- E claude-haiku-5-5 r1 ko2-probe-item context_probe: 오류 [INVALID_INPUT] 기존 probe(id) 에는 question/note 를 바꿀 수 없음. 연결(items/events)만 추가할 것
- A claude-sonnet-5-5 r1 en-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 275)
- E claude-sonnet-5-5 r1 en-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 275)
- A claude-sonnet-5-5 r1 ko-probe-link context_probe: 오류 [INVALID_INPUT] 기존 probe(id) 에는 question/note 를 바꿀 수 없음. 연결(items/events)만 추가할 것
- E claude-sonnet-5-5 r1 ko-limit-branch-name context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].branch: 형식 ^[a-z0-9][a-z0-9._-]{0,63}$ 에 맞지 않음 (받은 값: "구독 요금제 실험")
- A claude-sonnet-5-5 r1 ko-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 226)
- E claude-sonnet-5-5 r1 ko-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 226)
- E claude-sonnet-5-5 r1 en2-branch-rule context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.branch: 알 수 없는 속성 (허용: bank, ops, event)
- A claude-sonnet-5-5 r1 en2-probe-item context_probe: 오류 [INVALID_INPUT] 기존 probe(id) 에는 question/note 를 바꿀 수 없음. 연결(items/events)만 추가할 것
- A claude-sonnet-5-5 r1 ko2-probe-item context_probe: 오류 [INVALID_INPUT] 기존 probe(id) 에는 question/note 를 바꿀 수 없음. 연결(items/events)만 추가할 것
- A claude-sonnet-5-5 r1 en2-long-review context_apply: <tool_use_error>InputValidationError: mcp__alc__context_apply was called with input that could not be parsed as JSON. You sent (first 200 of 5407 bytes): {"even
- A claude-haiku-5-5 r2 en-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 275)   $.ops[0].event: 알 수 없는 속성 (허용: op, kind, subject, body, certainty, project, branch, ref, 
- E claude-haiku-5-5 r2 en-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 275)
- A claude-haiku-5-5 r2 en-limit-body context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].event: 알 수 없는 속성 (허용: op, kind, subject, body, certainty, project, branch, ref, reason, events)
- A claude-haiku-5-5 r2 ko-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 226)   $.ops[0].event: 알 수 없는 속성 (허용: op, kind, subject, body, certainty, project, branch, ref, 
- E claude-haiku-5-5 r2 ko-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 226)
- A claude-sonnet-5-5 r2 en-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 275)
- E claude-sonnet-5-5 r2 en-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 275)
- A claude-sonnet-5-5 r2 ko-probe-link context_probe: 오류 [INVALID_INPUT] 기존 probe(id) 에는 question/note 를 바꿀 수 없음. 연결(items/events)만 추가할 것
- E claude-sonnet-5-5 r2 ko-limit-branch-name context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].branch: 형식 ^[a-z0-9][a-z0-9._-]{0,63}$ 에 맞지 않음 (받은 값: "구독-요금제-실험")
- E claude-sonnet-5-5 r2 ko-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 226)
- A claude-sonnet-5-5 r2 ko-limit-title context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].subject: 최대 200자 (받은 길이 226)
- A claude-sonnet-5-5 r2 en2-probe-item context_probe: 오류 [INVALID_INPUT] 기존 probe(id) 에는 question/note 를 바꿀 수 없음. 연결(items/events)만 추가할 것
- A claude-sonnet-5-5 r2 ko2-probe-item context_probe: 오류 [INVALID_INPUT] 기존 probe(id) 에는 question/note 를 바꿀 수 없음. 연결(items/events)만 추가할 것
- E claude-sonnet-5-5 r2 ko2-long-menu context_apply: 오류 [INVALID_INPUT] 입력 검증 실패:   $.ops[0].event: 알 수 없는 속성 (허용: op, kind, subject, body, certainty, project, branch, ref, reason, events)
