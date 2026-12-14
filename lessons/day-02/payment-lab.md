# 케이크 테스트 결제

케이크를 하나 고르고 테스트 결제창에서 결제합니다. 서버가 토스페이먼츠의 승인을 확인하면 **결제가 승인되었습니다!**가 표시됩니다.

## Claude Code로 실행

수업 저장소를 복제한 뒤 `lessons/day-02/payment-starter` 폴더에서 Claude Code를 실행합니다. Node.js 24가 필요합니다.

> 이 폴더에서 npm ci를 실행하고 케이크 결제 예제의 실행 방법을 알려 줘. 먼저 모의 결제로 케이크를 선택하고 주문 결과 화면까지 확인해 줘.

```powershell
npm ci
npm test
npm start
```

[케이크 주문 화면](http://127.0.0.1:3000/cake.html)을 엽니다. 키 설정 전에는 **모의 승인 완료**가 표시됩니다.

## 토스 테스트 모드

1. `.env.example`을 같은 폴더에 `.env`로 복사해 엽니다. 토스페이먼츠 개발자센터의 **결제위젯 테스트 키** 한 쌍을 입력합니다. 클라이언트 키는 `TOSS_CLIENT_KEY`, 시크릿 키는 `TOSS_SECRET_KEY`입니다.
2. `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`로 생성한 값을 `ORDER_SIGNING_SECRET`에 넣습니다. `PAYMENT_MODE=toss-test`로 바꾸고 서버를 다시 실행합니다. `.env`는 자신의 컴퓨터에서 관리합니다.
3. 케이크를 골라 화면 금액이 바뀌는지 확인합니다. 결제 수단을 고르고 필수 약관을 확인한 뒤 **테스트 결제창 열기**를 누릅니다. 인증 후 **결제가 승인되었습니다!**와 선택한 케이크·금액을 확인합니다.

[공개 예제 코드](https://github.com/DevYeop/sesac-fintech-domain-basics/tree/main/lessons/day-02/payment-starter) · [토스페이먼츠 결제위젯 연동 안내](https://docs.tosspayments.com/guides/v2/payment-widget/integration)
