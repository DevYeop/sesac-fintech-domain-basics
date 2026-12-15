# 2일차 · 케이크 예약 실습

**오후 실습** · [환경 준비와 플랜 모드](afternoon.md) · [공개 GitHub 제출 양식](submission.md)

[수업 장표](https://sesac-fintech-domain-basics.vercel.app/lessons/day-02/index.html) · [가상 예약 화면](starter/index.html) · [NotebookLM에 넣을 기획안과 질문](notebooklm.md) · [요약 노트 양식](summary.md)

| 시간 | 장표 | 수업에서 남길 것 |
| --- | --- | --- |
| 09:00 | [01~11](index.html#1) | 매장 결제와 온라인 예약 비교, 핵심 용어를 자기 말로 정리하기 |
| 10:00 | [12~16](index.html#12) | 정산 예정일과 실제 입금을 어디서 확인할지 정리 |
| 11:00 | [17~19](index.html#17) | 결제 결과에 따른 고객 안내와 부분취소, [케이크 테스트 결제](payment-lab.md) |
| 13:00 | [25~26](index.html#25) | Claude Code 기본 사용법, 환경 준비와 플랜 모드 |
| 14:00 | [23~24](index.html#23), [27](index.html#27) | 처리방침과 선택 동의 기획·구현, NotebookLM 점검 |
| 15:00 | [19](index.html#19), [27](index.html#27) | 회원 등록과 SQLite 기록, 토스 테스트 결제 확인 |
| 16:00 | [28~29](index.html#28) | 공개 GitHub 제출과 개인정보 모의 심사 |
| 17:00 | [30](index.html#30) | Q&A와 자기 말로 쓴 요약 세 줄 |

## 복제해서 바로 열기

Git과 Claude Code가 설치되어 있다면 아래 명령을 실행합니다. 이미 받은 저장소가 있으면 그 폴더에서 2일차 경로로 들어가면 됩니다. 로컬 미리보기에는 앱용 API 키나 패키지 설치가 필요 없습니다.

```bash
git clone https://github.com/DevYeop/sesac-fintech-domain-basics.git
cd sesac-fintech-domain-basics/lessons/day-02
claude
```

Claude Code에 **`/cake-lesson 예약 화면부터 열어 줘`**라고 입력합니다. 다음 작업은 **`/cake-lesson 홍보 문자 선택 동의의 기본 체크를 풀고 왜 고쳤는지 README에 한 줄 적어 줘`**처럼 시킵니다. Claude Code는 프로젝트 폴더에서 시작해야 스킬을 바로 찾습니다. [Claude Code의 폴더별 스킬 로딩](https://code.claude.com/docs/en/skills#load-skills-in-monorepos-and-subdirectories)

Claude Code를 쓸 수 없으면 `starter/index.html`을 브라우저에서 엽니다. 주소가 필요하면 이 폴더에서 `python -m http.server 4173 --bind 127.0.0.1 --directory starter`를 실행하고 [로컬 주소](http://127.0.0.1:4173/)를 엽니다. macOS에서 `python`이 없으면 `python3`를 씁니다. 포트가 이미 사용 중이면 사용하지 않는 번호를 선택합니다.

## 내 저장소에 올리기

자기 Fork 또는 쓰기 권한이 있는 실습 저장소에서 진행합니다. 다른 사람이 올린 변경이 있으면 작업 전에 `git pull`로 받습니다. 2일차 폴더에서 수정한 파일을 확인한 뒤 올립니다.

```bash
git status --short
git add starter/index.html README.md
git commit -m "Improve cake pickup screen"
git push
```

Vercel의 **New Project → Import Git Repository**에서 내 저장소를 고릅니다. **Framework Preset**은 `Other`, **Root Directory**는 `lessons/day-02/starter`를 선택하고 배포합니다. 짝이 수정한 곳을 스스로 찾을 수 있는지 확인합니다.

## 내가 바꾼 이유

- 바꾼 화면과 원문에서 확인한 이유를 여기에 한 줄 씁니다.
