/**
 * Cliente HTTP mínimo da KwanzaPay (sandbox / produção futura).
 */
export class KwanzaPayError extends Error {
  constructor(message, { status, code, details } = {}) {
    super(message);
    this.name = 'KwanzaPayError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export class KwanzaPay {
  /**
   * @param {{ secretKey: string, baseUrl?: string }} options
   */
  constructor({ secretKey, baseUrl = 'http://localhost:4000/api/v1' } = {}) {
    if (!secretKey) {
      throw new Error('secretKey é obrigatória (sk_test_… ou sk_live_…).');
    }
    this.secretKey = secretKey;
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  async #request(path, { method = 'GET', body, idempotencyKey } = {}) {
    const headers = {
      Authorization: `Bearer ${this.secretKey}`,
      'Content-Type': 'application/json',
    };

    if (idempotencyKey) {
      headers['Idempotency-Key'] = idempotencyKey;
    }

    const response = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new KwanzaPayError(payload?.error?.message || 'Pedido KwanzaPay falhou.', {
        status: response.status,
        code: payload?.error?.code,
        details: payload?.error,
      });
    }

    return payload.data;
  }

  /**
   * Cria um pagamento e devolve checkout_url.
   * @param {{
   *   amount: number,
   *   currency?: string,
   *   description?: string,
   *   reference?: string,
   *   metadata?: Record<string, unknown>,
   *   idempotencyKey?: string
   * }} input
   */
  createPayment(input) {
    const { idempotencyKey, ...body } = input;
    return this.#request('/payments', {
      method: 'POST',
      body,
      idempotencyKey,
    });
  }

  getPayment(paymentId) {
    return this.#request(`/payments/${paymentId}`);
  }

  cancelPayment(paymentId) {
    return this.#request(`/payments/${paymentId}/cancel`, { method: 'POST' });
  }

  listPaymentMethods() {
    return this.#request('/payments/methods');
  }
}

export default KwanzaPay;
