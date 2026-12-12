import { randomUUID } from 'node:crypto';
import { ProviderAdapter } from './ProviderAdapter.js';

/**
 * Adaptador Sandbox — simula respostas sem dinheiro real.
 * outcome em metadata.simulate: succeeded | failed | pending
 */
export class SandboxAdapter extends ProviderAdapter {
  constructor() {
    super('sandbox');
  }

  async createPayment(payload) {
    const outcome = payload.metadata?.simulate || 'pending';
    const externalId = `sbx_${randomUUID().replaceAll('-', '').slice(0, 24)}`;

    if (outcome === 'failed') {
      return {
        externalId,
        status: 'failed',
        providerStatus: 'rejected',
        raw: { simulated: true, outcome },
      };
    }

    if (outcome === 'succeeded') {
      return {
        externalId,
        status: 'succeeded',
        providerStatus: 'approved',
        raw: { simulated: true, outcome },
      };
    }

    return {
      externalId,
      status: 'pending',
      providerStatus: 'awaiting_confirmation',
      raw: { simulated: true, outcome: 'pending' },
    };
  }

  async getPaymentStatus(externalId) {
    return {
      externalId,
      status: 'pending',
      providerStatus: 'awaiting_confirmation',
      raw: { simulated: true },
    };
  }

  async cancelPayment(externalId) {
    return {
      externalId,
      status: 'cancelled',
      providerStatus: 'cancelled',
      raw: { simulated: true },
    };
  }

  async refundPayment(externalId, amount) {
    return {
      externalId,
      status: 'refunded',
      amount,
      providerStatus: 'refunded',
      raw: { simulated: true },
    };
  }

  async verifyWebhook(_headers, body) {
    return { valid: true, event: body };
  }

  async getAvailableMethods() {
    return [
      {
        code: 'sandbox_simulate',
        name: 'Simulação Sandbox',
        currency: 'AOA',
        environments: ['sandbox'],
      },
    ];
  }
}
