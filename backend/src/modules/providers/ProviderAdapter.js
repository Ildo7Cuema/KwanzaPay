/**
 * Contrato comum dos adaptadores de provedores.
 * Implementações reais (EMIS, AppyPay, etc.) devem respeitar a documentação oficial.
 */
export class ProviderAdapter {
  constructor(code = 'base') {
    this.code = code;
  }

  async createPayment(_payload) {
    throw new Error('createPayment() não implementado');
  }

  async getPaymentStatus(_externalId) {
    throw new Error('getPaymentStatus() não implementado');
  }

  async cancelPayment(_externalId) {
    throw new Error('cancelPayment() não implementado');
  }

  async refundPayment(_externalId, _amount) {
    throw new Error('refundPayment() não implementado');
  }

  async verifyWebhook(_headers, _body) {
    throw new Error('verifyWebhook() não implementado');
  }

  async getAvailableMethods() {
    return [];
  }
}
