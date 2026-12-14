import app from './index.js';

const port = Number(process.env.PORT || 3000);
app.listen(port, '127.0.0.1', () => console.log(`주문 실습 http://127.0.0.1:${port}`));
