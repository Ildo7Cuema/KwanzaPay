import { ProviderAdapter } from './ProviderAdapter.js';

/**
 * Adaptador GPO EMIS (Multicaixa Express) — liquidação via banco de apoio BAI.
 *
 * Pendente de documentação e credenciais oficiais do BAI/EMIS.
 * Não inventar endpoints. Guia: docs/parceiro-bai-gpo.md
 */
export class EmisAdapter extends ProviderAdapter {
  constructor() {
    super('emis');
  }

  async createPayment() {
    throw new Error(
      'EmisAdapter (GPO via BAI) pendente de documentação/credenciais oficiais. Ver docs/parceiro-bai-gpo.md'
    );
  }
}
