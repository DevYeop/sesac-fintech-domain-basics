import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { request } from 'node:http';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { createApp } from '../lib/app.js';

const signing = 'ac'.repeat(32);
const mock = { ORDER_SIGNING_SECRET: signing };
const toss = { ...mock, PAYMENT_MODE: 'toss-test', TOSS_CLIENT_KEY: 'test_gck_fixture', TOSS_SECRET_KEY: 'test_gsk_fixture' };

async function server(t, env = mock, options = {}) {
  const app = createApp(env, { fetchImpl: () => { throw Error('offline'); }, ...options });
  const listener = app.listen(0, '127.0.0.1');
  await once(listener, 'listening');
  t.after(() => new Promise(resolve => listener.close(resolve)));
  const base = 'http://127.0.0.1:' + listener.address().port;
  return async (path, body) => {
    return new Promise((resolve, reject) => {
      const req = request(base + path, {
        method: body === undefined ? 'GET' : 'POST', headers: { 'Content-Type': 'application/json' }
      }, async response => {
        try {
          const chunks = [];
          for await (const chunk of response) chunks.push(chunk);
          resolve({ status: response.statusCode, data: JSON.parse(Buffer.concat(chunks)) });
        } catch (err) { reject(err); }
      });
      req.on('error', reject);
      req.end(JSON.stringify(body));
    });
  };
}
async function order(api, scenario = 'approve') {
  const { status, data } = await api('/api/orders', { scenario, amount: 1 });
  assert.equal(status, 201);
  assert.equal(data.amount, 3000);
  assert.ok(data.orderId.length <= 64);
  return { orderId: data.orderId, amount: data.amount, paymentKey: 'mock_' + data.orderId };
}

test('3,000원 주문을 다른 서버에서 동시에 다시 확인해도 같은 결과를 준다', async t => {
  const first = await server(t), second = await server(t);
  const purchase = await order(first);
  const results = await Promise.all([first, second, second].map(api => api('/api/confirm', purchase)));
  for (const result of results) assert.deepEqual(result, { status: 200, data: { outcome: 'paid', orderId: purchase.orderId, amount: 3000 } });
});

test('모의 거절·금액 불일치·변경한 주문번호·잘못된 결제 키를 구분한다', async t => {
  const api = await server(t);
  const input = await order(api, 'decline');
  assert.equal((await api('/api/confirm', input)).status, 422);
  for (const changed of [{ amount: 1 }, { orderId: input.orderId.replace('no_', 'ok_') }, { paymentKey: 'different' }]) {
    assert.equal((await api('/api/confirm', { ...input, ...changed })).status, 400);
  }
});

test('라이브 키·혼합 키·키 누락·배포 서명 누락 시 시작을 중단한다', () => {
  for (const env of [
    { ...toss, TOSS_CLIENT_KEY: 'live_gck_fixture' }, { ...toss, TOSS_SECRET_KEY: 'live_gsk_fixture' },
    { ...toss, PAYMENT_MODE: 'mock', TOSS_SECRET_KEY: 'live_gsk_fixture' }, { ...toss, TOSS_SECRET_KEY: '' },
    { VERCEL: '1' }, { PAYMENT_MODE: 'live' }
  ]) assert.throws(() => createApp(env));
});

test('선택한 케이크 가격으로만 주문을 승인한다', async t => {
  const api = await server(t, toss, { fetchImpl: async (_url, options) => {
    const input = JSON.parse(options.body);
    return Response.json({ ...input, status: 'DONE', currency: 'KRW', totalAmount: input.amount });
  } });
  assert.equal((await api('/api/orders', { productId: 'missing' })).status, 400);
  const { data: order } = await api('/api/orders', { productId: 'chocolate', amount: 1 });
  assert.equal(order.amount, 32000);
  const payment = { orderId: order.orderId, amount: order.amount, paymentKey: 'provider-example' };
  assert.equal((await api('/api/confirm', { ...payment, amount: 30000 })).status, 400);
  const result = await api('/api/confirm', payment);
  assert.equal(result.status, 200);
  assert.equal(result.data.orderName, '초콜릿 케이크');
  assert.equal(result.data.amount, 32000);
});

test('승인 응답 유실 후 조회를 대조하고 재요청에도 같은 멱등 키를 쓴다', async t => {
  const attempts = [];
  let confirmed;
  const api = await server(t, toss, { fetchImpl: async (url, options) => {
    if (options.method === 'POST') {
      assert.equal(url, 'https://api.tosspayments.com/v1/payments/confirm');
      assert.equal(options.headers.Authorization, 'Basic ' + Buffer.from(toss.TOSS_SECRET_KEY + ':').toString('base64'));
      const input = JSON.parse(options.body);
      attempts.push(options.headers['Idempotency-Key']);
      confirmed = { ...input, status: 'DONE', currency: 'KRW', totalAmount: input.amount };
      throw Error('simulated lost reply');
    }
    assert.ok(url.endsWith('/orders/' + confirmed.orderId));
    return Response.json(confirmed);
  }});
  const input = { ...await order(api), paymentKey: 'provider-example' };
  const config = await api('/api/product');
  assert.equal(config.data.clientKey, toss.TOSS_CLIENT_KEY);
  assert.ok(!JSON.stringify(config).includes(toss.TOSS_SECRET_KEY));
  assert.equal((await api('/api/confirm', { ...input, amount: 1 })).status, 400);
  assert.equal(attempts.length, 0);
  for (let i = 0; i < 2; i++) assert.equal((await api('/api/confirm', input)).status, 200);
  assert.equal(attempts[0], 'student-' + input.orderId);
  assert.equal(attempts[0], attempts[1]);
});

test('토스 모의 응답에서 DONE·거절·미확인·다른 결제의 응답을 구분한다', async t => {
  let data;
  const api = await server(t, toss, { fetchImpl: async () => Response.json(data) });
  const input = await order(api);
  const paid = { ...input, status: 'DONE', currency: 'KRW', totalAmount: input.amount };
  for (const [change, expected] of [[{}, 200], [{ status: 'ABORTED' }, 422], [{ status: 'IN_PROGRESS' }, 503],
    [{ orderId: 'other' }, 503], [{ paymentKey: 'other' }, 503], [{ totalAmount: 1 }, 503], [{ currency: 'USD' }, 503]]) {
    data = { ...paid, ...change };
    assert.equal((await api('/api/confirm', input)).status, expected);
  }
  const offline = await server(t, toss);
  assert.equal((await offline('/api/confirm', input)).status, 503);
});

test('S2 로컬 PostgreSQL에 중복 승인 한 행과 거절 한 행이 남는다', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(await readFile(new URL('../schema.sql', import.meta.url), 'utf8'));
  const api = await server(t, mock, { db });
  const success = await order(api), denied = await order(api, 'decline');
  assert.equal((await api('/api/confirm', denied)).status, 422);
  const repeated = await Promise.all([1, 2, 3].map(() => api('/api/confirm', success)));
  assert.deepEqual(repeated.map(r => r.status), [200, 200, 200]);
  const { rows } = await db.query('SELECT status, approved_at, payment_key FROM student_payment_orders ORDER BY status');
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0], { status: 'declined', approved_at: null, payment_key: null });
  assert.equal(rows[1].status, 'paid');
  assert.equal(rows[1].payment_key, success.paymentKey);
  const retry = await api('/api/confirm', success);
  assert.equal(retry.status, 200);
  assert.deepEqual((await db.query("SELECT approved_at FROM student_payment_orders WHERE status = 'paid'")).rows[0].approved_at, rows[1].approved_at);
});
