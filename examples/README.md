# 핀테크 PM 실습 예제

[브라우저에서 열기](https://sesac-fintech-domain-basics.vercel.app/examples/index.html) · [결제 교안 64장](https://sesac-fintech-domain-basics.vercel.app/#64)

강사는 [시연 진행표와 사전 설정](INSTRUCTOR_DEMO.md) 순서대로 준비합니다.

브라우저에 공개한 예제는 모의 모드로 동작합니다. 학생은 로그인이나 API 키 입력 없이 각 화면을 눌러 볼 수 있습니다. 교실에서 실제 공급자를 시연할 때는 강사가 로컬에서 자기 계정으로 실행합니다.

| 주제 | 눌러 볼 것 | 강사 시연에서 비교할 것 |
| --- | --- | --- |
| LLM 채팅 | 질문을 직접 입력하고 후속 질문으로 이어 갑니다. 기존 문의 분류 예제도 열 수 있습니다. | 로컬 예제에서 Claude 응답을 확인한 뒤 주문 기록과 비교 |
| 소셜 로그인 | 로그인 요청 → 인증 → 앱으로 복귀 | GitHub 승인 전후, 우리 앱의 로그인 상태와 로그아웃 |
| HTML·CSS·React | 상품 → 로그인 → 결제 모달 → 완료·중단·대기 | 결제 전에 로그인해도 원래 상품과 가격을 이어 가는 UX |
| 개인정보 동의·공지 | 기본 미선택인 알림 동의, 문안 버전 확인, 문자·알림톡 모의 접수 | 처리방침 공개, 선택 동의, 발송 접수와 실제 도착 기록 |
| 토스 테스트 결제 | 스타터 ZIP을 풀고 모의 승인과 재확인 | 테스트 카드 인증 뒤 서버 승인, 같은 주문 다시 열기 |

## 로컬 시작

Node.js 24에서 저장소 루트를 열고 다음을 실행합니다. 패키지 설치 없이 시작할 수 있습니다.

```powershell
git clone https://github.com/DevYeop/sesac-fintech-domain-basics.git
cd sesac-fintech-domain-basics
Copy-Item examples/.env.example examples/.env
node --env-file-if-exists=examples/.env examples/server.mjs
```

[http://127.0.0.1:4173/examples/](http://127.0.0.1:4173/examples/)에서 예제를 엽니다. `.env`를 수정하면 서버를 끈 뒤 다시 시작하세요. 예제 서버는 같은 컴퓨터에서만 작동합니다. React와 ReactDOM은 기존 교안에 포함한 공개 배포 파일을 재사용했고 `vendor/`에 라이선스를 넣었습니다.

## 강사의 실제 서비스 연결

- **Claude**. `examples/.env`에 `ANTHROPIC_API_KEY`를 넣습니다. 기본 모델은 Claude Haiku 4.5입니다. 바꾸려면 `ANTHROPIC_MODEL`에 구조화 출력을 지원하는 모델 ID를 넣으세요. 두 서비스의 키가 있으면 Claude로 연결합니다. [Claude Messages API](https://platform.claude.com/docs/en/api/messages)
- **OpenAI**. 강사 프로젝트의 `OPENAI_API_KEY`와 구조화 출력을 지원하는 `OPENAI_MODEL`을 로컬 `.env`에 넣습니다. LLM 화면에서 가상 문의를 고릅니다. 코드가 모델에 보내는 대상은 샘플 문장입니다. [Responses API](https://platform.openai.com/docs/api-reference/responses/create)
- **GitHub 소셜 로그인**. GitHub의 **Settings → Developer settings → OAuth Apps**에서 시연용 앱을 만듭니다. Homepage URL은 `http://127.0.0.1:4173/examples/`, Authorization callback URL은 `http://127.0.0.1:4173/examples/oauth/callback`으로 등록합니다. `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`을 로컬에 입력합니다. 시연 서버는 이메일·저장소 권한을 요청하지 않고 사용자 이름을 잠시 세션에 보관합니다. [GitHub OAuth 웹 흐름](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps)
- **SOLAPI**. 강사 계정의 `SOLAPI_API_KEY`, `SOLAPI_API_SECRET`과 본인 휴대폰 번호 `SOLAPI_TEST_TO`를 로컬에 입력합니다. 문자는 등록한 발신번호 `SOLAPI_FROM`과 실제 공개 주소 `SOLAPI_POLICY_URL`을 설정합니다. 메시지 길이에 따라 자동으로 문자 유형이 선택됩니다. 알림톡은 연동 채널 `SOLAPI_PF_ID`와 **변수가 없는 안내용 승인 템플릿** `SOLAPI_TEMPLATE_ID`를 넣습니다. 대체 발송은 꺼져 있습니다. 화면에서 실제 발송에 체크하고 한 건만 요청한 뒤 SOLAPI 전송 내역에서 확인합니다. 키와 테스트 번호는 발표 화면과 저장소에 올리지 마세요. [인증 방식](https://solapi.com/developers/api/authentication-api-key) · [메시지 발송](https://solapi.com/developers/api/messages) · [카카오 알림톡 준비](https://solapi.com/guides/kakao-ata-guide)
- **토스페이먼츠**. 결제 스타터 ZIP 안의 README를 따라 Node.js 24로 모의 결제를 먼저 열어 봅니다. 테스트 키를 연결할 때는 수강생마다 자기 키를 로컬 서버에 설정합니다. [테스트 환경](https://docs.tosspayments.com/guides/v2/get-started/environment)

## 수업에서 확인하기

정량 집계, 주문번호와 거래 상태는 서버 기록으로 확인합니다. LLM은 고객이 어떤 불편을 말했는지 분류하는 데 사용합니다. 개인정보 예제의 보관 기간은 가상 문안입니다. 실제 운영에서는 선택 동의 대상, 고지 방법, 공개한 처리방침을 서비스 기준에 맞춰 정합니다. [개인정보 보호법 제22조·제30조](https://www.law.go.kr/lsInfoP.do?lsiSeq=289415)
