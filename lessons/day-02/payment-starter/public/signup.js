import { post } from './api.js';

const form = document.querySelector('#signup');
const button = form.querySelector('button');
const status = document.querySelector('#signup-status');

form.addEventListener('submit', async event => {
  event.preventDefault();
  button.disabled = true;
  status.textContent = '등록 중입니다.';
  const data = new FormData(form);
  try {
    const { next } = await post('/api/class-signups', {
      name: data.get('name'),
      phone: data.get('phone'),
      marketing: data.has('marketing'),
    });
    window.location.assign(next);
  } catch (error) {
    status.textContent = error.status === 400 ? error.message : '등록을 확인하지 못했습니다. 실습 서버를 확인하세요.';
    button.disabled = false;
  }
});
