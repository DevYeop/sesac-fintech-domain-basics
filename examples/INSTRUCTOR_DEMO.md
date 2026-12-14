# 강사용 시연 진행표

**30분** · 리포트 한 건을 사는 흐름으로 시작해 토스 테스트 승인, 고객 문의 분류, 개인정보 동의와 공지까지 보여 줍니다. [결제 교안 64장](https://sesac-fintech-domain-basics.vercel.app/#64) · [MVP 교안 5장](https://sesac-fintech-domain-basics.vercel.app/lessons/mvp/index.html#5) · [수강생용 예제](https://sesac-fintech-domain-basics.vercel.app/examples/index.html)

## 수업 전에 준비할 것

1. **브라우저 탭** · 위 교안과 공개 예제를 열어 둡니다. 연결이 막히면 공개 예제에서 모의 모드로 같은 순서를 진행할 수 있습니다. 결제 스타터는 [예제의 토스 테스트 결제 탭](https://sesac-fintech-domain-basics.vercel.app/examples/index.html#payment)에서 받습니다.
2. **로컬 예제 서버** · Node.js 24로 [저장소](https://github.com/DevYeop/sesac-fintech-domain-basics)를 내려받습니다. `examples/.env.example`을 `examples/.env`로 복사하고 아래 값을 넣습니다. 저장소 루트에서 `node --env-file-if-exists=examples/.env examples/server.mjs`로 시작합니다. [로컬 예제 열기](http://127.0.0.1:4173/examples/)
3. **토스 스타터** · ZIP을 풀고 `student-payment-starter` 폴더에서 `npm.cmd ci`, `npm.cmd test`를 실행합니다. `npm.cmd start`로 모의 승인을 먼저 봅니다. `.env.example`을 `.env`로 복사해 아래 토스 설정을 넣고 서버를 다시 시작합니다. [로컬 결제창 열기](http://127.0.0.1:3000/)

| 연결 | 미리 넣거나 등록할 것 |
| --- | --- |
| **GitHub 로그인** | OAuth App을 만들고 콜백을 `http://127.0.0.1:4173/examples/oauth/callback`으로 등록합니다. `examples/.env`에 `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`을 넣고 로그인·로그아웃을 한 번 확인합니다. [공식 OAuth 가이드](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps) |
| **OpenAI** | `examples/.env`에 `OPENAI_API_KEY`, 구조화 출력을 지원하는 `OPENAI_MODEL`을 넣습니다. 가상 문의 한 건에서 유형과 원문 근거가 나오는지 확인합니다. [Responses API](https://platform.openai.com/docs/api-reference/responses/create) |
| **토스페이먼츠** | 스타터의 `.env`에 `PAYMENT_MODE=toss-test`와 같은 세트의 테스트 `TOSS_CLIENT_KEY`, `TOSS_SECRET_KEY`를 넣습니다. `node -p "require('node:crypto').randomBytes(32).toString('hex')"`로 만든 로컬 서명 값을 `ORDER_SIGNING_SECRET`에 넣습니다. 결제창 상단의 **토스 테스트 결제** 문구부터 확인합니다. [테스트 환경](https://docs.tosspayments.com/guides/v2/get-started/environment) |
| **SOLAPI** | `examples/.env`에 `SOLAPI_API_KEY`, `SOLAPI_API_SECRET`, 강사 본인 번호 `SOLAPI_TEST_TO`를 넣습니다. 문자는 등록한 `SOLAPI_FROM`과 공개 처리방침 주소 `SOLAPI_POLICY_URL`을 넣습니다. 알림톡은 `SOLAPI_PF_ID`와 **변수가 없는 승인 템플릿** `SOLAPI_TEMPLATE_ID`를 준비합니다. 시연할 채널 하나를 고르고 전송 내역 탭을 열어 둡니다. [메시지 API](https://solapi.com/developers/api/messages) · [알림톡 준비](https://solapi.com/guides/kakao-ata-guide) |

수강생은 공개 예제부터 열면 됩니다. 강사의 API 키와 테스트 전화번호는 로컬 설정에 두고, 카드 정보와 함께 화면 공유에서 가립니다.

## 화면을 띄우는 순서

| 시간 | 어디서 | 보여 줄 일 |
| --- | --- | --- |
| 0~5분 | 공개 예제 **React 화면 흐름** | 비로그인 상태에서 **결제하기 → 로그인하고 결제 이어가기**. 같은 상품과 가격이 모달에 남아 있는지 봅니다. |
| 5~9분 | 로컬 예제 **소셜 로그인** | **GitHub로 로그인 → 승인 → 우리 앱으로 돌아오기 → 로그아웃**. 로그인 전후 화면을 비교합니다. |
| 9~18분 | 교안 **64~68장**, 로컬 결제 스타터 | 카드 인증 뒤 서버에서 3,000원 테스트 승인과 주문번호를 확인합니다. **같은 주문 다시 확인**과 새로고침을 해 보고, 다음 주문은 창을 닫아 중단 상태를 봅니다. |
| 18~23분 | MVP 교안 **5장**, 로컬 예제 **LLM 채팅** | “결제했는데 리포트가 안 열려요”라고 보내고 “그럼 어디서 확인하죠?”로 이어 묻습니다. 실제 주문 상태를 어디서 봐야 하는지 가상 주문 기록과 비교합니다. |
| 23~28분 | 로컬 예제 **개인정보 동의·공지** | 선택 동의가 꺼진 상태에서 저장하고, 처리방침 링크를 엽니다. 준비한 채널로 강사 번호 한 건만 요청한 뒤 접수와 도착 상태를 구분해 보여 줍니다. |
| 28~30분 | 교안 **69장**, 공개 예제 | 실습 안내와 프롬프트를 받고, 자기 PoC에서 결제해 볼 상품 하나를 정합니다. |

토스 시연이 막히면 스타터의 `PAYMENT_MODE=mock`으로 전환합니다. LLM, 로그인, 문자·알림톡은 공개 예제로 바로 이어갈 수 있습니다. SOLAPI 응답이 끊기면 다시 보내기 전에 전송 내역을 확인합니다. [상세 설정과 실행 명령](README.md)
