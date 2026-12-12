import { SandboxAdapter } from './SandboxAdapter.js';
import { EmisAdapter } from './EmisAdapter.js';
import { AppyPayAdapter } from './AppyPayAdapter.js';

const adapters = {
  sandbox: new SandboxAdapter(),
  emis: new EmisAdapter(),
  appypay: new AppyPayAdapter(),
};

export function getProviderAdapter(code = 'sandbox') {
  const adapter = adapters[code];
  if (!adapter) {
    throw new Error(`Provedor desconhecido: ${code}`);
  }
  return adapter;
}

export function listProviderAdapters() {
  return Object.keys(adapters);
}
