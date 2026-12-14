import { noticeText, orders, policyVersion, samples } from './samples.js';

const { createElement: h, useEffect, useRef, useState } = window.React;
const tabs = { llm: 'LLM 채팅', login: '소셜 로그인', flow: 'React 화면 흐름', privacy: '개인정보 동의·공지', payment: '토스 테스트 결제' };
const path = '/examples';
const topic = () => Object.hasOwn(tabs, location.hash.slice(1)) ? location.hash.slice(1) : 'llm';
const result = text => h('p', { className: 'result', role: 'status' }, text);
const action = (label, onClick, disabled = false) => h('button', { type: 'button', onClick, disabled }, label);

async function request(name, body) {
  const response = await fetch(`${path}/api/${name}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error((await response.json().catch(() => ({}))).message ?? '요청 결과를 확인해 주세요.');
  return response.json();
}

function Steps({ labels, current }) {
  return h('ol', { className: 'flowline' }, labels.map((label, i) =>
    h('li', { key: label, 'data-step': i + 1, 'aria-current': current === i ? 'step' : undefined }, label)));
}

function mockChat(history) {
  const latest = history.at(-1).content;
  const question = /어디|다음|어떻게|얼마나|그럼/.test(latest)
    ? history.findLast(message => message.role === 'user' && /환불|취소|두 번|중복|리포트|안 열|승인|결제/.test(message.content))?.content ?? latest
    : latest;
  if (/환불|취소/.test(question)) return '주문 내역에서 해당 주문을 열고 환불 요청과 처리 상태를 확인해 보세요. 이 채팅에서는 실제 환불 여부를 조회할 수 없어요.';
  if (/두 번|중복/.test(question)) return '주문 내역과 카드 승인 내역을 먼저 비교해 보세요. 같은 금액이 두 번 보이면 주문번호를 적어 고객센터에 문의해 주세요.';
  if (/리포트|안 열|승인|결제/.test(question)) return '주문 내역에서 리포트 상태를 확인해 보세요. 준비 중이면 그 주문에서 기다리고, 완료된 뒤에는 리포트 열기 버튼을 눌러 주세요.';
  return '공개 시연에서는 결제, 리포트 열람, 환불 문의를 연습할 수 있어요. 위 예시 중 하나를 골라 질문해 보세요.';
}

function Llm({ settings }) {
  const [history, setHistory] = useState([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const log = useRef(null);
  const composer = useRef(null);
  const label = settings.llm ? settings.llmProvider : '모의 상담';
  const approved = orders.filter(state => state !== 'declined').length;
  const waiting = orders.filter(state => state === 'preparing').length;

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [history, busy]);

  async function send(event) {
    event.preventDefault();
    const content = draft.trim();
    if (busy || !content) return;
    const next = [...history, { role: 'user', content }];
    setHistory(next);
    setDraft('');
    setError('');
    setBusy(true);
    try {
      const messages = next.slice(-7).map(item => ({ ...item, content: item.content.slice(0, 400) }));
      const reply = settings.llm ? (await request('chat', { messages })).reply : mockChat(next);
      setHistory([...next, { role: 'assistant', content: reply }]);
    } catch {
      setHistory(history);
      setDraft(content);
      setError('응답을 받지 못했어요. 같은 질문을 다시 보내 보세요.');
    } finally {
      setBusy(false);
      composer.current?.focus();
    }
  }

  return h('section', { className: 'panel', 'aria-labelledby': 'llm-title' },
    h('div', { className: 'chat-heading' }, h('h2', { id: 'llm-title' }, '리포트샵 고객 문의 채팅'),
      h('span', { className: 'mode', title: settings.llm ? '로컬 서버에서 모델 호출' : '공개 예제의 시연용 답변' }, settings.llm ? `로컬 · ${label} 연결` : '모의 응답')),
    h('div', { className: 'chat-layout' },
      h('div', { className: 'chat-workspace' },
        h('ul', { className: 'chat-log', role: 'log', 'aria-label': '대화 기록', ref: log },
          h('li', { className: 'chat-bubble assistant' }, h('strong', null, '리포트샵'), '결제나 리포트에 관해 궁금한 점을 적어 주세요.'),
          history.map((item, i) => h('li', { key: i, className: `chat-bubble ${item.role}` },
            h('strong', null, item.role === 'user' ? '나' : label), item.content)),
          busy && h('li', { className: 'chat-wait' }, '응답을 기다리는 중…')),
        h('form', { className: 'chat-form', onSubmit: send },
          h('label', { className: 'chat-sr-only', htmlFor: 'chat-message' }, '문의 메시지'),
          h('input', { id: 'chat-message', ref: composer, value: draft, maxLength: 400, autoComplete: 'off', readOnly: busy,
            placeholder: '예: 결제했는데 리포트가 안 열려요', onChange: e => setDraft(e.target.value) }),
          h('button', { type: 'submit', className: 'primary', disabled: busy || !draft.trim() }, '보내기')),
        error && h('p', { className: 'chat-error', role: 'alert' }, error)),
      h('aside', { className: 'chat-examples' }, h('h3', null, '예시 질문'),
        h('div', { className: 'chat-prompts' }, samples.map(item => h('button', { key: item.type, type: 'button', disabled: busy,
          onClick: () => { setDraft(item.text); composer.current?.focus(); } }, item.type))),
        h('hr'), h('h3', null, '가상 주문 기록'),
        h('p', null, `주문 ${orders.length}건 · 승인 ${approved}건 · 제공 대기 ${waiting}건`),
        h('small', null, '승인 여부는 주문 기록에서 확인합니다. 채팅에는 가상 정보만 입력하세요.'),
        action('대화 지우기', () => { setHistory([]); setDraft(''); setError(''); composer.current?.focus(); }, busy || !history.length))),
    h('details', null, h('summary', null, '기존 문의 분류 예제'), h(Classification, { settings })));
}

function Classification({ settings }) {
  const [index, setIndex] = useState(0);
  const [output, setOutput] = useState('가상 문의를 골라 분류해 보세요.');
  const [busy, setBusy] = useState(false);
  const declined = orders.filter(state => state === 'declined').length;
  const waiting = orders.filter(state => state === 'preparing').length;
  const provider = settings.llmProvider ?? 'OpenAI';

  async function classify() {
    setBusy(true);
    try {
      const answer = settings.llm ? await request('classify', { index }) : samples[index];
      setOutput(`${settings.llm ? `${provider} 응답` : '가상 모델 응답'} · ${answer.type}\n근거 · ${answer.evidence}`);
    } catch (error) { setOutput(error.message); }
    finally { setBusy(false); }
  }

  return h('section', { className: 'panel', 'aria-labelledby': 'llm-title' },
    h('span', { className: 'mode' }, settings.llm ? `로컬 · ${provider} 연결` : '모의 실습'),
    h('h2', { id: 'llm-title' }, '주문은 코드로 집계하고 문의는 LLM으로 분류하기'),
    h('div', { className: 'columns' },
      h('section', { className: 'box' }, h('h3', null, '주문 기록'),
        h('p', null, `주문 ${orders.length}건 중 승인 ${orders.length - declined}건 · 제공 대기 ${waiting}건`),
        h('small', null, '승인 여부는 우리 주문 기록을 확인합니다.')),
      h('section', { className: 'box' }, h('h3', null, '가상 고객 문의'),
        h('label', null, '문의 선택 ', h('select', { value: index, disabled: busy, onChange: e => { setIndex(Number(e.target.value)); setOutput('선택한 문의를 분류해 보세요.'); } },
          samples.map((item, i) => h('option', { key: item.type, value: i }, item.type)))),
        h('p', null, samples[index].text), action(busy ? '확인 중' : '문의 분류하기', classify, busy))),
    result(output));
}

function Login({ settings, reload }) {
  const [mock, setMock] = useState(false);
  const [message, setMessage] = useState(() => new URLSearchParams(location.search).has('login_error') ? '인증이 중단됐어요. GitHub 로그인부터 다시 시작해 주세요.' : '');
  async function logout() {
    try { await request('logout', {}); await reload(); }
    catch (error) { setMessage(error.message); }
  }
  return h('section', { className: 'panel', 'aria-labelledby': 'login-title' },
    h('span', { className: 'mode' }, settings.oauth ? '로컬 · GitHub 연결' : '모의 실습'),
    h('h2', { id: 'login-title' }, '외부 계정으로 로그인하기'),
    h(Steps, { labels: ['로그인 요청', '외부 화면에서 승인', '우리 앱으로 돌아오기'], current: mock || settings.user ? 2 : 0 }),
    h('p', null, '예제는 사용자 이름만 화면에 보여 줍니다. 이메일과 저장소 권한은 요청하지 않습니다.'),
    h('div', { className: 'actions' }, settings.oauth
      ? settings.user ? action('로그아웃', logout) : h('a', { className: 'cta', href: `${path}/oauth/start` }, 'GitHub로 로그인')
      : action(mock ? '모의 로그아웃' : '모의 계정으로 로그인', () => setMock(!mock))),
    result(message || (settings.user ? `GitHub 로그인 완료 · ${settings.user}` : mock ? '모의 로그인 완료 · 실습 계정' : '로그인 전')));
}

function Checkout() {
  const [signed, setSigned] = useState(false);
  const [stage, setStage] = useState(0);
  const [testCase, setTestCase] = useState('paid');
  const [outcome, setOutcome] = useState('결제하기를 눌러 구매 흐름을 시작하세요.');
  const dialog = useRef(null);
  const states = { paid: '결제 완료 · 리포트 열림', pending: '승인 결과 확인 중 · 같은 주문을 다시 확인해 주세요.', canceled: '결제가 중단됐어요 · 주문으로 돌아갈 수 있어요.' };
  function pay() {
    if (signed) { setStage(2); dialog.current.showModal(); }
    else { setStage(1); setOutcome('먼저 로그인해 주세요. 로그인하면 주문을 이어서 결제합니다.'); }
  }
  function finish() { setOutcome(states[testCase]); setStage(3); dialog.current.close(); }
  return h('section', { className: 'panel', 'aria-labelledby': 'flow-title' },
    h('span', { className: 'mode' }, '모의 실습'), h('h2', { id: 'flow-title' }, '로그인 뒤 결제창으로 돌아오기'),
    h(Steps, { labels: ['상품', '로그인', '결제 모달', '주문 결과'], current: stage }),
    h('div', { className: 'box' }, h('p', null, '수업용 리포트 한 건 · 3,000원'),
      stage === 1 ? action('로그인하고 결제 이어가기', () => { setSigned(true); setStage(2); dialog.current.showModal(); }) :
        stage === 3 ? action('처음부터 연습', () => { setSigned(false); setStage(0); setOutcome('결제하기를 눌러 구매 흐름을 시작하세요.'); }) : action('결제하기', pay)),
    h('dialog', { ref: dialog, 'aria-labelledby': 'modal-title', onCancel: () => { setStage(3); setOutcome(states.canceled); } },
      h('h3', { id: 'modal-title' }, '테스트 결제 모달'),
      h('p', null, '리포트 한 건 · 3,000원'),
      h('label', null, '결과 고르기 ', h('select', { value: testCase, onChange: e => setTestCase(e.target.value) },
        h('option', { value: 'paid' }, '승인 완료'), h('option', { value: 'pending' }, '승인 지연'), h('option', { value: 'canceled' }, '고객 중단'))),
      h('div', { className: 'actions' }, action('선택한 결과 보기', finish),
        action('결제창 닫기', () => { setStage(3); setOutcome(states.canceled); dialog.current.close(); }))),
    result(outcome));
}

function Privacy({ settings }) {
  const [choice, setChoice] = useState(false);
  const [saved, setSaved] = useState('동의 선택을 저장하면 기록이 표시됩니다.');
  const [channel, setChannel] = useState('sms');
  const [confirm, setConfirm] = useState(false);
  const [message, setMessage] = useState('접수 상태를 확인해 보세요.');
  const [busy, setBusy] = useState(false);
  const real = settings.channels?.includes(channel);

  async function send() {
    setBusy(true);
    try {
      const reply = real ? await request('notice', { channel, confirm }) : { message: '모의 접수 완료 · 화면에서만 처리했습니다.' };
      setMessage(reply.message);
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); setConfirm(false); }
  }

  return h('section', { className: 'panel', 'aria-labelledby': 'privacy-title' },
    h('h2', { id: 'privacy-title' }, '동의를 받고, 바뀐 처리방침을 알리기'),
    h('div', { className: 'columns' },
      h('section', { className: 'box' }, h('h3', null, '선택 동의 연습'),
        h('p', null, '리포트 완료 문자에 휴대폰 번호를 쓰는 예시입니다. 거절해도 주문 내역에서 결과를 볼 수 있습니다.'),
        h('details', null, h('summary', null, '수집 목적과 보관 기간 확인'), h('p', null, `목적 · 리포트 완료 알림 / 항목 · 휴대폰 번호 / 보관 · 안내 발송 후 7일 / 문안 · ${policyVersion}`)),
        h('label', { className: 'form-row' }, h('input', { type: 'checkbox', checked: choice, onChange: e => setChoice(e.target.checked) }), '리포트 완료 문자 알림에 동의'),
        action('선택 저장', () => setSaved(`${policyVersion} · ${choice ? '선택 동의함' : '선택 동의하지 않음'} · ${new Date().toLocaleTimeString('ko-KR')}`)), result(saved)),
      h('section', { className: 'box' }, h('h3', null, '처리방침 변경 공지'),
        h('label', null, '발송 채널 ', h('select', { value: channel, disabled: busy, onChange: e => { setChannel(e.target.value); setConfirm(false); setMessage('선택한 채널의 접수 상태를 확인해 보세요.'); } },
          h('option', { value: 'sms' }, '문자'), h('option', { value: 'ata' }, '카카오 알림톡'))),
        h('p', { className: 'notice-preview' }, noticeText),
        h('p', null, h('a', { href: '/#57' }, '처리방침 공개와 안내 교안 보기')),
        real && h('label', { className: 'form-row' }, h('input', { type: 'checkbox', checked: confirm, onChange: e => setConfirm(e.target.checked) }), '내 테스트 번호로 실제 발송을 요청합니다.'),
        action(busy ? '접수 확인 중' : real ? 'SOLAPI에 한 건 요청' : '모의 접수하기', send, busy || (real && !confirm)), result(message))),
    h('small', null, '동의 화면은 선택 기록을 연습하는 예제입니다. 공지 발송은 따로 실행하고, 접수 뒤 도착 여부는 SOLAPI 전송 내역에서 확인합니다.'));
}

function Payment() {
  return h('section', { className: 'panel' }, h('h2', null, '토스 테스트 결제를 내 PoC에 붙이기'),
    h(Steps, { labels: ['주문 저장', '카드 인증', '서버 승인', '결과 확인'] }),
    h('p', null, '스타터는 기본값이 모의 모드입니다. 토스 테스트 키를 설정하면 실제 출금 없이 승인 결과를 확인할 수 있어요.'),
    h('div', { className: 'actions' }, h('a', { className: 'cta', href: '/examples/toss-payment-starter.zip', download: true }, '결제 스타터 ZIP 받기'),
      h('a', { href: '/#69' }, '실습 안내·복사용 프롬프트')));
}

function App() {
  const [selected, setSelected] = useState(topic);
  const [settings, setSettings] = useState({});
  const reload = async () => {
    if (!['localhost', '127.0.0.1'].includes(location.hostname)) return;
    const response = await fetch(`${path}/api/settings`).catch(() => null);
    if (response?.ok) setSettings(await response.json());
  };
  useEffect(() => {
    const update = () => setSelected(topic());
    addEventListener('hashchange', update);
    reload();
    return () => removeEventListener('hashchange', update);
  }, []);
  const panels = { llm: Llm, login: Login, flow: Checkout, privacy: Privacy, payment: Payment };
  return h(window.React.Fragment, null,
    h('nav', { className: 'topics', 'aria-label': '실습 주제' }, Object.entries(tabs).map(([key, title]) =>
      h('a', { href: `#${key}`, key, 'aria-current': selected === key ? 'page' : undefined }, title))),
    h(panels[selected], { settings, reload }));
}

window.ReactDOM.createRoot(document.getElementById('app')).render(h(App));
