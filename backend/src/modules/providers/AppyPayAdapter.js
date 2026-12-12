import { ProviderAdapter } from './ProviderAdapter.js';

/**
 * Estrutura pendente — requer documentação e credenciais oficiais AppyPay.
 */
export class AppyPayAdapter extends ProviderAdapter {
  constructor() {
    super('appypay');
  }

  async createPayment() {
    throw new Error('AppyPayAdapter pendente de documentação/credenciais oficiais.');
  }
}
