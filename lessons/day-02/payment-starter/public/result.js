import { post } from './api.js';
const query = new URLSearchParams(location.search);
if (query.has('cake')) document.querySelector('#product-link').href = '/cake.html';
const orderId = query.get('orderId');
const modeLabel = document.querySelector('#mode');
const title = document.querySelector('#title');
const detail = document.querySelector('#detail');
const repeat = document.querySelector('#repeat');
const resultLabels = {
  mock: { mode: '모의 결제', paid: '모의 승인 완료', declined: '모의 승인 거절' },
  'toss-test': { mode: '토스 테스트 결제', paid: '토스 테스트 승인 완료', declined: '토스 테스트 승인 실패' }
};

async function confirm() {
  repeat.disabled = true;
  modeLabel.textContent = '서버의 결제 모드 확인 중';
  title.textContent = '서버 확인 중';
  detail.textContent = '';
  let labels;
  try {
    const response = await fetch('/api/product');
    if (!response.ok) throw new Error();
    const { mode } = await response.json();
    if (!Object.hasOwn(resultLabels, mode)) throw new Error();
    labels = resultLabels[mode];
    modeLabel.textContent = labels.mode;

    if (mode === 'toss-test' && !query.has('paymentKey') && (query.has('failed') || query.has('code'))) {
      title.textContent = '토스 테스트 인증 미완료';
      detail.textContent = '인증을 마쳤다는 결과를 받지 못했어요. 상품 화면으로 돌아가세요.';
      repeat.hidden = true;
      return;
    }

    const { amount, orderName, orderId: verifiedOrderId } = await post('/api/confirm', {
      orderId, amount: Number(query.get('amount')), paymentKey: query.get('paymentKey')
    });
    title.textContent = orderName && mode === 'toss-test' ? '결제가 승인되었습니다!' : labels.paid;
    detail.textContent = `${orderName || '결제 정책 연습장 1권'} · ${amount.toLocaleString('ko-KR')}원\n주문번호 ${verifiedOrderId}`;
    repeat.hidden = Boolean(orderName);
  } catch (err) {
    if (!labels) {
      modeLabel.textContent = '결제 모드 확인 필요';
      title.textContent = '결제 모드를 확인하지 못했어요';
      detail.textContent = '서버에 연결되는지 확인한 뒤 다시 눌러 주세요.';
      repeat.hidden = false;
      return;
    }
    title.textContent = err.status === 422 ? labels.declined : err.status === 400 ? '주문 정보 확인 필요' : '결과 확인 중';
    detail.textContent = err.status ? err.message : '통신이 끊겼습니다. 같은 주문을 다시 확인하세요.';
    if (err.orderId) detail.textContent += '\n주문번호 ' + err.orderId;
    repeat.hidden = err.status === 400 || err.status === 422;
  } finally {
    repeat.disabled = false;
  }
}
repeat.onclick = confirm;
await confirm();
