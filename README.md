# 원장 시뮬레이터 (Ledger Simulator)

트립스토어 예약 한 건의 결제·할인·환불·정산 흐름이 원장(rsv_ledger_items)에
어떻게 쌓여야 하는지를 시각화·검증하는 도구.

## 라이브 (시뮬레이션 전용)

https://seohyeonkimextriber.github.io/ledger-simulator/

> 🔒 실 예약 검증(admin API)은 로컬에서만 동작합니다.

## 로컬 실행

```bash
npm install
npm run dev       # http://localhost:3458
```

## 정책 출처

- [원장 항목별 amount 검증 백시트](https://app.notion.com/p/37986ade8e7781d597d9cb42ed82b832)
- [QA 2 트래커](https://app.notion.com/p/37586ade8e7781f78288c2d1dd6e5bca)
- [예약 케이스 카탈로그](https://app.notion.com/p/37986ade8e7781828fdfd3ad6af379bc)

## 구성

- `lib/policy.ts` — typeCode별 주체×차원 영향 정의
- `lib/simulator.ts` — 시나리오 → 원장 자동 생성 엔진
- `lib/presets.ts` — 33개 시나리오 (트립스토어/SSG/11번가/NOL/카카오쇼핑/네이버쇼핑/카카오뱅크/맘맘/특수/취소/이슈 #1~#6/701/606)
- `lib/expected.ts` — 시나리오별 기대 잔액 계산
- `lib/realFetch.ts` + `app/api/ledger/[code]` — 실 예약 API 프록시
- `lib/history.ts` — 검증 히스토리 localStorage

## 사용 흐름

1. 좌측에서 시나리오 선택 (채널×결제유형×할인 매트릭스)
2. 중앙에서 입력값 직접 수정 (인원/할인/상태 등)
3. 원장 항목 자동 생성 + 주체별 잔액 자동 검증
4. 예약상태를 CANCELED로 바꾸면 위약금·환불 입력 섹션 자동 노출
