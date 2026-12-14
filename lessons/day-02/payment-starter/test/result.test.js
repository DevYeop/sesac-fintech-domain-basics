import test from 'node:test';
import assert from 'node:assert/strict';

const order = 'orderId=DEMO&amount=3000&paymentKey=sample';
const cases = [
  ['모의 승인', 'mock', order + '&mode=toss-test', 200, '모의 결제', '모의 승인 완료'],
  ['모의 거절', 'mock', order + '&failed=1&code=sample', 422, '모의 결제', '모의 승인 거절'],
  ['토스 승인', 'toss-test', order + '&mode=mock', 200, '토스 테스트 결제', '토스 테스트 승인 완료'],
  ['토스 승인 거절', 'toss-test', order + '&failed=1', 422, '토스 테스트 결제', '토스 테스트 승인 실패'],
  ['토스 인증 미완료', 'toss-test', 'failed=1&code=sample&message=외부문구', null, '토스 테스트 결제', '토스 테스트 인증 미완료'],
  ['결과 미확인', 'toss-test', order, 503, '토스 테스트 결제', '결과 확인 중'],
  ['잘못된 주문번호', 'mock', 'orderId=주소입력&amount=3000&paymentKey=sample', 400, '모의 결제', '주문 정보 확인 필요'],
  ['서버 모드 조회 실패', null, order + '&mode=toss-test', null, '결제 모드 확인 필요', '결제 모드를 확인하지 못했어요'],
];

for (const [name, mode, search, status, badge, title] of cases) {
  test('결과 화면 · ' + name, async t => {
    const elements = Object.fromEntries(['#mode', '#title', '#detail', '#repeat'].map(id => [id, {}]));
    globalThis.document = { querySelector: id => elements[id] };
    globalThis.location = { search };
    t.after(() => {
      delete globalThis.document;
      delete globalThis.location;
    });
    const fetcher = t.mock.method(globalThis, 'fetch', async path => {
      if (path === '/api/product') return Response.json(mode ? { mode } : {}, { status: mode ? 200 : 503 });
      assert.equal(path, '/api/confirm');
      const data = status === 200 ? { amount: 3000 } : { message: '서버 판정' };
      if ([200, 422, 503].includes(status)) data.orderId = '서버주문';
      return Response.json(data, { status });
    });
    const moduleUrl = new URL('../public/result.js', import.meta.url);
    moduleUrl.search = new URLSearchParams({ testcase: name });
    await import(moduleUrl);
    assert.equal(elements['#title'].textContent, title);
    assert.equal(elements['#mode'].textContent, badge);
    assert.deepEqual(fetcher.mock.calls.map(call => call.arguments[0]),
      status ? ['/api/product', '/api/confirm'] : ['/api/product']);
    assert.doesNotMatch(elements['#detail'].textContent, /외부문구|주소입력|DEMO/);
    if ([200, 422, 503].includes(status)) assert.match(elements['#detail'].textContent, /서버주문/);
    if (status === 200) assert.match(elements['#detail'].textContent, /3,000원/);
  });
}
