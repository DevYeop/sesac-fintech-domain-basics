import { post } from './api.js';
const pay = document.querySelector('#pay');
const decline = document.querySelector('#decline');
const note = document.querySelector('#note');
const cakeOptions = document.querySelector('#cake-options');

async function init() {
  const response = await fetch(cakeOptions ? '/api/cakes' : '/api/product');
  if (!response.ok) throw new Error();
  const { product, cakes, mode, clientKey } = await response.json();
  const mock = mode === 'mock';
  let selection = product ?? cakes[0];
  const price = document.querySelector('#price');
  const showPrice = () => { price.textContent = selection.amount.toLocaleString('ko-KR') + '원'; };
  showPrice();
  if (cakeOptions) {
    cakeOptions.disabled = true;
    cakes.forEach((cake, index) => {
      const label = document.createElement('label');
      const input = Object.assign(document.createElement('input'), {
        type: 'radio', name: 'cake', value: cake.id, checked: index === 0
      });
      label.append(input, cake.name + ' · ' + cake.amount.toLocaleString('ko-KR') + '원');
      cakeOptions.append(label);
      input.addEventListener('change', () => {
        selection = cake;
        showPrice();
        if (!mock) payment.setAmount({ currency: 'KRW', value: cake.amount }).catch(() => {
          note.textContent = '결제창 금액을 갱신하지 못했습니다. 결제 버튼을 눌러 다시 시도하세요.';
        });
      });
    });
  }
  document.querySelector('#mode').textContent = mock ? '모의 결제' : '토스 테스트 결제';
  let payment;
  if (!mock) {
    await new Promise((resolve, reject) => {
      const sdk = document.createElement('script');
      sdk.src = 'https://js.tosspayments.com/v2/standard';
      sdk.onload = resolve;
      sdk.onerror = reject;
      document.head.append(sdk);
    });
    payment = window.TossPayments(clientKey).widgets({ customerKey: window.TossPayments.ANONYMOUS });
    await payment.setAmount({ currency: 'KRW', value: selection.amount });
    await Promise.all([
      payment.renderPaymentMethods({ selector: '#payment-method', variantKey: 'DEFAULT' }),
      payment.renderAgreement({ selector: '#agreement', variantKey: 'AGREEMENT' })
    ]);
  }

  async function buy(scenario) {
    pay.disabled = decline.disabled = true;
    if (cakeOptions) cakeOptions.disabled = true;
    note.textContent = '주문번호를 받고 있습니다.';
    try {
      const { orderId, orderName, amount } = await post('/api/orders', { scenario, productId: cakeOptions ? selection.id : undefined });
      const url = new URL('/result.html', location.origin);
      if (cakeOptions) url.searchParams.set('cake', '1');
      if (mock) {
        for (const [key, value] of Object.entries({ orderId, paymentKey: 'mock_' + orderId, amount })) url.searchParams.set(key, value);
        location.assign(url);
        return;
      }
      await payment.setAmount({ currency: 'KRW', value: amount });
      const fail = new URL(url);
      fail.searchParams.set('failed', '1');
      await payment.requestPayment({ orderId, orderName, successUrl: url.href, failUrl: fail.href });
    } catch (error) {
      const code = typeof error.code === 'string' && /^[A-Z_]+$/.test(error.code) ? ` (${error.code})` : '';
      note.textContent = '결제 수단과 필수 약관 동의를 확인한 뒤 다시 시도하세요.' + code;
    } finally {
      pay.disabled = decline.disabled = false;
      if (cakeOptions) cakeOptions.disabled = false;
    }
  }
  pay.textContent = mock ? '모의 승인 실습' : '테스트 결제창 열기';
  pay.onclick = () => buy('approve');
  decline.onclick = () => buy('decline');
  decline.hidden = !mock;
  if (cakeOptions) cakeOptions.disabled = false;
  pay.disabled = false;
}
init().catch(() => { note.textContent = '상품 정보를 불러오지 못했습니다. 서버 설정을 확인한 뒤 새로고침하세요.'; });
