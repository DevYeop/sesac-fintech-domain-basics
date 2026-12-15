import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';

const config = [
  'PAYMENT_MODE=toss-test',
  'TOSS_CLIENT_KEY=',
  'TOSS_SECRET_KEY=',
  'ORDER_SIGNING_SECRET=' + randomBytes(32).toString('hex'),
  '',
].join('\n');

try {
  writeFileSync('.env', config, { flag: 'wx', mode: 0o600 });
  console.log('.env를 만들었습니다. TOSS_CLIENT_KEY와 TOSS_SECRET_KEY 두 줄에 테스트 키를 입력하세요.');
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  console.log('기존 .env를 사용합니다. 토스 테스트 결제에는 PAYMENT_MODE=toss-test가 필요합니다.');
}
