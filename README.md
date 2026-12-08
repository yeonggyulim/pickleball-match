# 🏓 피클볼 대진표 · 스코어보드

체육관·코트에서 한 손으로 쓰기 좋은 **피클볼 오픈플레이 대진표 & 실시간 스코어보드**입니다.

👉 **https://yeonggyulim.github.io/pickleball-match/**

## 기능

- **참가자 등록** — 카톡 명단을 쉼표·줄바꿈·공백 그대로 붙여넣으면 한 번에 추가 (샘플 8명 원클릭)
- **모임 설정** — 코트 1~6개, 복식/단식, 목표 점수 11점/15점, 라운드 수
- **스마트 대진표 자동 생성** — 경기 횟수(휴식)를 균등하게 맞추고, 이전 라운드와 같은 파트너·상대 조합을 최소화하는 매칭
- **휴식 인원 표시 & 자리 바꾸기** — 두 선수를 탭해 코트/팀/휴식 자리를 교체
- **실시간 스코어보드** — 코트별 큰 `+1` / `−1` 버튼, 경기 완료 즉시 저장
- **개인 순위표** — 승/패/승률/득실차 자동 계산, 순위표 제공
- **카톡 공유 복사** — 대진표 / 결과·순위를 단톡방에 바로 붙여넣기
- **자동 저장** — `localStorage`에 모임 상태 저장, 새 모임 초기화 지원

## 개발

```bash
npm install
npm run dev     # 로컬 개발
npm run build   # 타입 검사 + 프로덕션 빌드
```

대진 매칭 알고리즘 검증:

```bash
npx esbuild scripts/check-schedule.ts --bundle --format=esm --platform=node --outfile=/tmp/check.mjs && node /tmp/check.mjs
```

## 배포

빌드 결과를 `gh-pages` 브랜치에 올려 GitHub Pages에서 서비스합니다.

```bash
sh scripts/deploy-gh-pages.sh
```

자동 배포 워크플로는 `ci/deploy.yml`에 있습니다. 이 파일을 `.github/workflows/deploy.yml`로 옮겨 저장소에 추가하고 Pages 소스를 "GitHub Actions"로 바꾸면 `main` 푸시 시 자동 배포로 전환됩니다.

- React 18 + TypeScript + Vite
- GitHub Pages base path: `/pickleball-match/`
