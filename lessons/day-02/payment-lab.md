# 케이크 테스트 결제

케이크를 하나 고르고 테스트 결제창에서 결제합니다. 서버가 토스페이먼츠의 승인을 확인하면 **결제가 승인되었습니다!**가 표시됩니다.

## 테스트 키 두 개 넣고 실행

Node.js 24와 Git이 설치된 터미널에서 아래 명령을 실행합니다. 이미 받은 저장소가 있다면 `git pull`로 최신 예제를 받고 `lessons/day-02/payment-starter` 폴더로 이동합니다.

```bash
git clone https://github.com/DevYeop/sesac-fintech-domain-basics.git
cd sesac-fintech-domain-basics/lessons/day-02/payment-starter
npm ci
npm run setup
```

같은 폴더에 생긴 `.env`를 열고, 토스페이먼츠 개발자센터의 **결제위젯 테스트 키** 한 쌍을 입력합니다. Windows에서는 `notepad .env`로 열 수 있습니다.

- `TOSS_CLIENT_KEY=` 뒤에 클라이언트 키 (`test_gck_`로 시작)
- `TOSS_SECRET_KEY=` 뒤에 시크릿 키 (`test_gsk_`로 시작)

저장하고 `npm start`를 실행한 뒤 [케이크 주문 화면](http://127.0.0.1:3000/cake.html)을 엽니다. Windows PowerShell에서 실행 정책 오류가 나면 `npm` 대신 `npm.cmd`를 사용합니다.

케이크를 골라 금액을 확인하고 **테스트 결제창 열기**를 누릅니다. 인증 후 **결제가 승인되었습니다!**와 선택한 케이크·금액을 확인합니다.

설정 명령은 새 `.env`에 테스트 모드와 주문 서명용 값을 자동으로 넣습니다. 이전 실습에서 만든 `.env`를 쓰는 경우 `PAYMENT_MODE=toss-test`와 유효한 `ORDER_SIGNING_SECRET`을 확인하세요. `.env`에는 시크릿 키가 들어 있으므로 자신의 컴퓨터에서 관리합니다.

[공개 예제 코드](https://github.com/DevYeop/sesac-fintech-domain-basics/tree/main/lessons/day-02/payment-starter) · [토스페이먼츠 결제위젯 연동 안내](https://docs.tosspayments.com/guides/v2/payment-widget/integration)
