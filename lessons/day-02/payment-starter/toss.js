// 토스의 서버 응답에서 주문번호, 결제 키, 금액, 최종 상태를 함께 대조한다.
export async function confirmToss(input, secret, fetchImpl) {
  const { orderId, paymentKey, amount } = input;
  const headers = { Authorization: 'Basic ' + Buffer.from(secret + ':').toString('base64') };
  async function request(path, options) {
    try {
      const response = await fetchImpl('https://api.tosspayments.com/v1/payments/' + path, {
        ...options, redirect: 'error', signal: AbortSignal.timeout(8000)
      });
      return { status: response.status, data: await response.json() };
    } catch {
      return { status: 0, data: {} };
    }
  }
  function matches(data) {
    return data?.orderId === orderId && data.paymentKey === paymentKey &&
      data.totalAmount === amount && data.currency === 'KRW';
  }
  const result = await request('confirm', {
    method: 'POST', headers: { ...headers, 'Content-Type': 'application/json', 'Idempotency-Key': 'student-' + orderId },
    body: JSON.stringify(input)
  });
  if (result.status === 200 && matches(result.data) && result.data.status === 'DONE') return 'paid';
  // 응답 유실·중복 요청은 기존 주문을 조회한 뒤 판정한다.
  const current = await request('orders/' + encodeURIComponent(orderId), { headers });
  if (current.status === 200 && matches(current.data)) {
    if (current.data.status === 'DONE') return 'paid';
    if (['ABORTED', 'EXPIRED', 'CANCELED'].includes(current.data.status)) return 'declined';
  }
  if (current.status === 404 && ['REJECT_CARD_COMPANY', 'REJECT_ACCOUNT_PAYMENT', 'INVALID_CARD_EXPIRATION'].includes(result.data?.code)) return 'declined';
  return 'pending';
}
