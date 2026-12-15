# 오후 실습 · 케이크 예약 PoC

회원 등록 → 케이크 선택 → 토스 테스트 결제까지 만듭니다. 등록 화면에서 개인정보 처리방침을 열 수 있고, 광고 수신에 동의하지 않아도 다음 화면으로 갈 수 있어야 합니다.

## 1. Claude로 환경 준비

```bash
git clone https://github.com/DevYeop/sesac-fintech-domain-basics.git
cd sesac-fintech-domain-basics/lessons/day-02
claude
```

Claude Code에 **`/cake-poc 환경 준비해 줘`**를 입력합니다. 이 명령으로 기본 서버가 뜨는 것부터 확인합니다. 수동으로 실행할 때는 `payment-starter`에서 [Node.js 24](https://nodejs.org/en/download) 설치를 확인하고 `npm ci`, `npm run classroom`을 실행합니다. Windows PowerShell의 실행 정책에서 막히면 `npm.cmd`를 사용합니다.

[회원 등록 화면](http://127.0.0.1:3000/signup.html)을 열고 가상 이름과 `010-0000-0000`을 입력합니다. 광고 동의는 비운 채 등록하고 케이크 결제 결과까지 확인합니다. 키 설정 전에는 모의 승인으로 실행할 수 있습니다.

## 2. 플랜 모드에서 기획

Claude Code에서 **플랜 모드**를 선택하고 아래처럼 요청합니다.

> 오후 실습 안내와 기존 코드를 읽어 줘. 어떤 정보가 왜 필요한지, 언제 삭제하는지, 처리방침을 어디에 공개할지 나에게 물어봐 줘. 가입 → 케이크 → 결제 결과를 Mermaid로 그리고, 내가 합의할 때까지 수정할 파일과 검수 순서만 정리해 줘.

로그인·비밀번호·문자 발송·관리자 화면은 범위 밖입니다. 회원 등록은 가입 폼과 동의 기록을 확인하는 실습이며, 케이크 페이지는 독립적으로도 열립니다.

## 3. 계획대로 수정하고 결제

- **기술 스택** · HTML·CSS·JavaScript, Node.js 24, Express, Node 내장 SQLite. 기존 UI와 토스 결제 코드를 사용합니다.
- **수정할 곳** · `payment-starter/public/signup.html`, `privacy.html`의 수집 목적·공개 위치·동의 문구를 고칩니다. 실제 데이터 저장과 문구가 달라지면 `lib/signup.js`도 맞춥니다.
- **SQLite** · 이름, 번호, 광고 동의 여부, 방침 버전, 기록 시각을 로컬에 저장합니다. SQL에서 광고 동의 거절을 `0`으로 확인합니다.
- **테스트 결제** · [키 설정 순서](payment-lab.md)를 따라 테스트 키를 입력한 뒤 `npm run classroom`으로 다시 시작합니다. 브라우저에서 가입 → 케이크 선택 → **결제가 승인되었습니다!**를 확인합니다.
- **제출 전** · [NotebookLM 실습 안내](notebooklm.md)로 방침을 점검하고, [제출 양식](submission.md)을 자기 저장소 README에 붙입니다.
