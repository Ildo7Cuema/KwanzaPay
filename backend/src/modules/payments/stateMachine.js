const TRANSITIONS = {
  created: ['pending', 'processing', 'cancelled', 'expired'],
  pending: ['processing', 'succeeded', 'failed', 'cancelled', 'expired'],
  processing: ['succeeded', 'failed', 'cancelled', 'expired'],
  succeeded: ['refunded', 'partially_refunded'],
  failed: [],
  cancelled: [],
  expired: [],
  refunded: [],
  partially_refunded: ['refunded', 'partially_refunded'],
};

export function canTransition(fromStatus, toStatus) {
  return (TRANSITIONS[fromStatus] || []).includes(toStatus);
}

export function assertTransition(fromStatus, toStatus) {
  if (fromStatus === toStatus) return;
  if (!canTransition(fromStatus, toStatus)) {
    const error = new Error(
      `Transição de estado inválida: ${fromStatus} → ${toStatus}`,
    );
    error.code = 'INVALID_STATE_TRANSITION';
    error.statusCode = 409;
    throw error;
  }
}
