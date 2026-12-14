import { createHash, createHmac, randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { noticeText, samples } from './samples.js';

const base = '/examples';
const fileTypes = {
  'index.html': 'text/html; charset=utf-8', 'app.js': 'text/javascript; charset=utf-8',
  'samples.js': 'text/javascript; charset=utf-8', 'style.css': 'text/css; charset=utf-8',
  'vendor/react.min.js': 'text/javascript; charset=utf-8', 'vendor/react-dom.min.js': 'text/javascript; charset=utf-8',
  'toss-payment-starter.zip': 'application/zip',
};
const random = () => randomBytes(32).toString('base64url');
const cookie = (name, value, seconds) => `${name}=${value}; Path=${base}/; HttpOnly; SameSite=Lax; Max-Age=${seconds}`;

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

function redirect(res, location) {
  res.writeHead(302, { Location: location });
  res.end();
}

async function requestBody(req, limit = 4096) {
  let bytes = 0;
  const chunks = [];
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > limit) return null;
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks)); }
  catch { return null; }
}

export function demoServer(env = process.env, send = fetch) {
  const port = Number(env.DEMO_PORT || 4173);
  const origin = `http://127.0.0.1:${port}`;
  const callback = `${origin}${base}/oauth/callback`;
  const oauth = Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET);
  const llmProvider = env.ANTHROPIC_API_KEY ? 'Claude' : env.OPENAI_API_KEY && env.OPENAI_MODEL ? 'OpenAI' : null;
  const channels = [];
  if (env.SOLAPI_API_KEY && env.SOLAPI_API_SECRET && /^010[0-9]{8}$/.test(env.SOLAPI_TEST_TO ?? '')) {
    if (/^\d{8,11}$/.test(env.SOLAPI_FROM ?? '') && /^https:\/\/[^\s]+$/.test(env.SOLAPI_POLICY_URL ?? '')) channels.push('sms');
    if (env.SOLAPI_PF_ID && env.SOLAPI_TEMPLATE_ID) channels.push('ata');
  }
  const attempts = new Map();
  const sessions = new Map();
  let noticePending = false;
  let nextNotice = 0;

  async function provider(url, init) {
    const response = await send(url, { ...init, redirect: 'error', signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error('Provider request did not succeed');
    return response.json();
  }

  async function askClaude(messages, system, format) {
    const reply = await provider('https://api.anthropic.com/v1/messages', {
      method: 'POST', headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: env.ANTHROPIC_MODEL || 'claude-haiku-4-5-20251001', max_tokens: 420, system, messages,
        ...(format && { output_config: { format } }),
      }),
    });
    return (reply.content ?? []).filter(item => item.type === 'text').map(item => item.text).join('').trim();
  }

  async function askOpenAI(input, instructions, format) {
    const reply = await provider('https://api.openai.com/v1/responses', {
      method: 'POST', headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: env.OPENAI_MODEL, store: false, max_output_tokens: 420, instructions, input,
        ...(format && { text: { format } }),
      }),
    });
    const contents = (reply.output ?? []).filter(item => item.type === 'message').flatMap(item => item.content ?? []);
    return contents.filter(item => item.type === 'output_text').map(item => item.text).join('').trim();
  }

  async function classify(index) {
    const sample = samples[index];
    const types = samples.map(item => item.type);
    const instructions = '가상의 고객 문의를 주어진 유형 중 하나로 분류하고 근거가 되는 짧은 원문 그대로를 반환하세요. 실제 승인이나 환불 여부를 추정하지 마세요.';
    const schema = {
      type: 'object', properties: { type: { type: 'string', enum: types }, evidence: { type: 'string' } },
      required: ['type', 'evidence'], additionalProperties: false,
    };
    const format = { type: 'json_schema', schema };
    const answer = llmProvider === 'Claude'
      ? await askClaude([{ role: 'user', content: sample.text }], instructions, format)
      : await askOpenAI(sample.text, instructions, { ...format, name: 'classification', strict: true });
    const data = JSON.parse(answer);
    if (!types.includes(data.type) || typeof data.evidence !== 'string' || !data.evidence || !sample.text.includes(data.evidence)) throw new Error('Invalid classification');
    return { type: data.type, evidence: data.evidence };
  }

  async function sendNotice(channel) {
    const date = new Date().toISOString();
    const salt = randomBytes(16).toString('hex');
    const signature = createHmac('sha256', env.SOLAPI_API_SECRET).update(date + salt).digest('hex');
    const message = channel === 'sms' ? {
      from: env.SOLAPI_FROM, text: `${noticeText} ${env.SOLAPI_POLICY_URL}`,
    } : {
      type: 'ATA', kakaoOptions: { pfId: env.SOLAPI_PF_ID, templateId: env.SOLAPI_TEMPLATE_ID, disableSms: true },
    };
    return provider('https://api.solapi.com/messages/v4/send-many/detail', {
      method: 'POST', headers: {
        Authorization: `HMAC-SHA256 apiKey=${env.SOLAPI_API_KEY}, date=${date}, salt=${salt}, signature=${signature}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ messages: [{ ...message, to: env.SOLAPI_TEST_TO }], strict: true, allowDuplicates: false }),
    });
  }

  const server = createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    if (req.headers.host !== `127.0.0.1:${port}`) return json(res, 403, { message: '127.0.0.1 주소에서 열어 주세요.' });
    if (req.method === 'POST' && req.headers.origin !== origin) return json(res, 403, { message: '같은 실습 화면에서 실행해 주세요.' });
    const url = new URL(req.url, origin);
    const { pathname } = url;
    const session = /(?:^|; )lesson_session=([\w-]+)/.exec(req.headers.cookie ?? '')?.[1];
    const attempt = /(?:^|; )lesson_oauth=([\w-]+)/.exec(req.headers.cookie ?? '')?.[1];
    for (const map of [attempts, sessions]) {
      for (const [key, record] of map) if (record.until <= Date.now()) map.delete(key);
    }
    try {
      if (req.method === 'GET' && pathname === `${base}/api/settings`) {
        return json(res, 200, { llm: Boolean(llmProvider), llmProvider, oauth, user: sessions.get(session)?.login ?? '', channels });
      }
      if (req.method === 'GET' && pathname === `${base}/oauth/start` && oauth) {
        const state = random();
        const verifier = random();
        attempts.set(state, { verifier, until: Date.now() + 300000 });
        res.setHeader('Set-Cookie', cookie('lesson_oauth', state, 300));
        const query = new URLSearchParams({ client_id: env.GITHUB_CLIENT_ID, redirect_uri: callback, scope: '', state,
          code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256' });
        return redirect(res, `https://github.com/login/oauth/authorize?${query}`);
      }
      if (req.method === 'GET' && pathname === `${base}/oauth/callback` && oauth) {
        const code = url.searchParams.get('code');
        const state = url.searchParams.get('state');
        const pending = state && state === attempt ? attempts.get(state) : null;
        if (pending) attempts.delete(state);
        res.setHeader('Set-Cookie', cookie('lesson_oauth', '', 0));
        try {
          if (!code || !pending) throw new Error('Expired or missing authorization');
          const token = await provider('https://github.com/login/oauth/access_token', {
            method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET,
              code, redirect_uri: callback, code_verifier: pending.verifier }),
          });
          if (!token.access_token) throw new Error('No token');
          const profile = await provider('https://api.github.com/user', {
            headers: { Authorization: `Bearer ${token.access_token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'sesac-fintech-demo' },
          });
          if (typeof profile.login !== 'string' || !profile.login) throw new Error('No user');
          const id = random();
          sessions.delete(session);
          sessions.set(id, { login: profile.login, until: Date.now() + 3600000 });
          res.setHeader('Set-Cookie', [cookie('lesson_oauth', '', 0), cookie('lesson_session', id, 3600)]);
          return redirect(res, `${base}/#login`);
        } catch { return redirect(res, `${base}/?login_error=1#login`); }
      }
      if (req.method === 'POST' && pathname === `${base}/api/logout`) {
        sessions.delete(session);
        res.setHeader('Set-Cookie', cookie('lesson_session', '', 0));
        return json(res, 200, { ok: true });
      }
      if (req.method === 'POST' && pathname === `${base}/api/classify` && llmProvider) {
        const input = await requestBody(req);
        if (!Number.isInteger(input?.index) || !samples[input.index]) return json(res, 400, { message: '수업용 문의를 골라 주세요.' });
        return json(res, 200, await classify(input.index));
      }
      if (req.method === 'POST' && pathname === `${base}/api/chat` && llmProvider) {
        const messages = (await requestBody(req, 10000))?.messages;
        if (!Array.isArray(messages) || !messages.length || messages.length > 7 || messages.length % 2 === 0 ||
            messages.some((item, i) => item?.role !== (i % 2 === 0 ? 'user' : 'assistant') ||
              typeof item.content !== 'string' || !item.content.trim() || item.content.length > 400)) {
          return json(res, 400, { message: '질문은 400자 이내로 적어 주세요.' });
        }
        const history = messages.map(({ role, content }) => ({ role, content }));
        const instructions = '당신은 수업용 가상 리포트샵 고객 지원 도우미입니다. 고객은 주문 내역에서 결제·환불 상태를 보고, 리포트가 준비되면 같은 화면의 리포트 열기 버튼을 누릅니다. 이 서비스 정보와 대화에 근거해 쉬운 한국어로 세 문장 이내로 답하세요. 실제 주문 기록은 볼 수 없으므로 승인·환불 여부를 단정하지 마세요. 안내에 없는 메뉴나 대기 시간을 지어내지 말고, 개인정보나 카드 번호도 요청하지 마세요. 마크다운과 이모지 없이 평문으로 답하세요.';
        const reply = llmProvider === 'Claude' ? await askClaude(history, instructions) : await askOpenAI(history, instructions);
        if (!reply) throw new Error('Empty chat reply');
        return json(res, 200, { reply });
      }
      if (req.method === 'POST' && pathname === `${base}/api/notice`) {
        const input = await requestBody(req);
        if (input?.confirm !== true || !channels.includes(input?.channel)) return json(res, 400, { message: '발송 설정과 확인 체크를 확인해 주세요.' });
        if (noticePending || nextNotice > Date.now()) return json(res, 429, { message: '이전 요청을 SOLAPI 전송 내역에서 확인해 주세요.' });
        noticePending = true;
        try {
          const reply = await sendNotice(input.channel);
          if (reply.failedMessageList?.length || !reply.groupInfo?.groupId) return json(res, 502, { message: '발송을 접수하지 못했어요. SOLAPI 전송 내역을 확인해 주세요.' });
          return json(res, 200, { message: `발송 접수 · 그룹 ID ${reply.groupInfo.groupId}\n도착 여부는 SOLAPI에서 확인해 주세요.` });
        } catch { return json(res, 502, { message: '접수 결과를 확인하지 못했어요. 다시 누르기 전에 SOLAPI 전송 내역을 확인해 주세요.' }); }
        finally { nextNotice = Date.now() + 30000; noticePending = false; }
      }
      if (req.method === 'GET' && pathname === base) return redirect(res, `${base}/`);
      if (req.method === 'GET' && (pathname === '/' || pathname === '/index.html')) {
        const html = await readFile(new URL('../index.html', import.meta.url)).catch(() => readFile(new URL('../lesson.html', import.meta.url)));
        res.writeHead(200, { 'Content-Type': fileTypes['index.html'] });
        return res.end(html);
      }
      const file = pathname === `${base}/` ? 'index.html' : pathname.startsWith(`${base}/`) ? pathname.slice(base.length + 1) : '';
      if (req.method === 'GET' && Object.hasOwn(fileTypes, file)) {
        const bytes = await readFile(new URL(file, import.meta.url));
        res.writeHead(200, { 'Content-Type': fileTypes[file] });
        return res.end(bytes);
      }
      return json(res, 404, { message: '요청한 실습 화면을 찾을 수 없어요.' });
    } catch { return json(res, 502, { message: '응답을 확인하지 못했어요. 로컬 설정과 공급자 상태를 확인해 주세요.' }); }
  });
  return { server, port, origin };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const { server, port, origin } = demoServer();
  server.listen(port, '127.0.0.1', () => console.log(`${origin}${base}/`));
}
