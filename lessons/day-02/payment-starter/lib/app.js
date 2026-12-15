import express from 'express';
import pg from 'pg';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { confirmToss } from '../toss.js';
import { registerSignup } from './signup.js';

const product = { id: 'decision-sheet-v1', name: '결제 정책 연습장', amount: 3000 };
const cakes = [
  { id: 'strawberry', name: '딸기 생크림 케이크', amount: 30000 },
  { id: 'chocolate', name: '초콜릿 케이크', amount: 32000 },
  { id: 'cheesecake', name: '바스크 치즈케이크', amount: 28000 },
];
const orderPattern = /^(ok|no|ts)_([0-9a-f]{32})_([0-9a-f]{24})$/;

export function createApp(env = {}, { fetchImpl = fetch, db } = {}) {
  const mode = env.PAYMENT_MODE || 'mock';
  if (!['mock', 'toss-test'].includes(mode)) throw new Error('PAYMENT_MODE 값을 확인하세요.');
  const ck = env.TOSS_CLIENT_KEY || '';
  const sk = env.TOSS_SECRET_KEY || '';
  if ((ck || sk || mode === 'toss-test') && !(/^test_gck_[A-Za-z0-9_]+$/.test(ck) && /^test_gsk_[A-Za-z0-9_]+$/.test(sk))) {
    throw new Error('토스 주문서형 결제용 테스트 키 한 쌍을 입력하세요.');
  }
  let signingKey = env.ORDER_SIGNING_SECRET;
  if (!signingKey && !env.VERCEL && !env.DATABASE_URL && mode === 'mock') signingKey = randomBytes(32).toString('hex');
  if (!signingKey || !/^[a-f0-9]{64}$/i.test(signingKey)) throw new Error('ORDER_SIGNING_SECRET에 직접 만든 64자리 16진수를 넣으세요.');
  const store = db ?? (env.DATABASE_URL ? new pg.Pool({ connectionString: env.DATABASE_URL, max: 2, connectionTimeoutMillis: 5000 }) : null);
  function sign(prefix, nonce, product) {
    return createHmac('sha256', signingKey).update([prefix, nonce, product.id, product.amount].join(':')).digest('hex').slice(0, 24);
  }

  const app = express();
  app.disable('x-powered-by');
  app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  app.use(express.json({ limit: '4kb' }));
  if (env.CLASS_SIGNUP === '1' && !env.VERCEL) registerSignup(app);
  app.get('/api/product', (_req, res) => res.json({ product, mode, clientKey: mode === 'toss-test' ? ck : null }));
  app.get('/api/cakes', (_req, res) => res.json({ cakes, mode, clientKey: mode === 'toss-test' ? ck : null }));
  app.post('/api/orders', async (req, res) => {
    const selected = req.body?.productId === undefined ? product : cakes.find(item => item.id === req.body.productId);
    if (!selected) return res.status(400).json({ message: '판매 중인 케이크를 선택하세요.' });
    const rejected = mode === 'mock' && req.body?.scenario === 'decline';
    const prefix = mode === 'toss-test' ? 'ts' : rejected ? 'no' : 'ok';
    const nonce = randomBytes(16).toString('hex');
    const orderId = [prefix, nonce, sign(prefix, nonce, selected)].join('_');
    if (store) await store.query('INSERT INTO student_payment_orders (order_id, amount, mode) VALUES ($1, $2, $3)', [orderId, selected.amount, mode]);
    res.status(201).json({ orderId, orderName: selected.name, amount: selected.amount });
  });
  app.post('/api/confirm', async (req, res) => {
    const { orderId, paymentKey, amount } = req.body ?? {};
    const match = typeof orderId === 'string' && orderId.match(orderPattern);
    const selected = match && [product, ...cakes].find(item =>
      timingSafeEqual(Buffer.from(match[3]), Buffer.from(sign(match[1], match[2], item))));
    if (!selected || (match[1] === 'ts') !== (mode === 'toss-test')) {
      return res.status(400).json({ message: '이 서버에서 발급한 주문번호를 확인하세요.' });
    }
    if (amount !== selected.amount) return res.status(400).json({ message: '주문 금액과 요청 금액이 다릅니다.' });
    const paid = { outcome: 'paid', orderId, amount, ...(selected !== product && { orderName: selected.name }) };
    if (typeof paymentKey !== 'string' || !paymentKey.length || paymentKey.length > 200 ||
        (mode === 'mock' && paymentKey !== 'mock_' + orderId)) {
      return res.status(400).json({ message: '결제 키를 확인하세요.' });
    }
    if (store) {
      const { rows } = await store.query(
        'SELECT payment_key FROM student_payment_orders WHERE order_id = $1 AND amount = $2 AND mode = $3',
        [orderId, amount, mode]);
      if (!rows.length) return res.status(400).json({ message: 'DB의 주문번호와 금액을 확인하세요.' });
      if (rows[0].payment_key !== null) {
        if (rows[0].payment_key !== paymentKey) return res.status(409).json({ message: '이미 다른 결제 키로 승인된 주문입니다.' });
        return res.json(paid);
      }
    }
    let outcome;
    if (mode === 'mock') outcome = match[1] === 'no' ? 'declined' : 'paid';
    else outcome = await confirmToss({ orderId, paymentKey, amount }, sk, fetchImpl);
    if (store && outcome !== 'paid') await store.query(
      "UPDATE student_payment_orders SET status = $2 WHERE order_id = $1 AND status IN ('created', 'pending')", [orderId, outcome]);
    if (outcome === 'declined') return res.status(422).json({ message: '승인이 거절됐습니다.', orderId });
    if (outcome === 'pending') return res.status(503).json({ message: '승인 결과를 확인 중입니다. 이 주문을 다시 확인하세요.', orderId });
    if (store) {
      const saved = await store.query(
        `UPDATE student_payment_orders SET status = 'paid', payment_key = $2, approved_at = COALESCE(approved_at, now())
         WHERE order_id = $1 AND amount = $3 AND mode = $4 AND (payment_key IS NULL OR payment_key = $2) RETURNING order_id`,
        [orderId, paymentKey, amount, mode]);
      if (saved.rows.length !== 1) return res.status(409).json({ message: '주문 기록을 확인하세요. 새 주문을 만들지 마세요.' });
    }
    res.json(paid);
  });
  app.get('/', (_req, res) => res.redirect('/index.html'));
  app.use(express.static(fileURLToPath(new URL('../public/', import.meta.url))));
  app.use((err, req, res, next) => {
    const bad = err.type === 'entity.parse.failed' || err.type === 'entity.too.large';
    res.status(bad ? 400 : 503).json({ message: bad ? '요청 형식을 확인하세요.' : '기록을 확인하지 못했습니다. 같은 요청으로 다시 확인하세요.' });
  });
  return app;
}
