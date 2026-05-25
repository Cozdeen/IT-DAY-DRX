const CHANNEL_NAME = 'acm:complaints';
let _channel = null;

function getChannel() {
  if (!_channel && typeof BroadcastChannel !== 'undefined') {
    _channel = new BroadcastChannel(CHANNEL_NAME);
  }
  return _channel;
}

/** Call after any create / update / assign / status-change */
export function notifyComplaintsChanged(detail = {}) {
  getChannel()?.postMessage({ type: 'complaints-changed', ...detail });
}

/**
 * Subscribe to cross-tab complaint changes.
 * Returns an unsubscribe function -- call it in useEffect cleanup.
 */
export function onComplaintsChanged(callback) {
  const ch = getChannel();
  if (!ch) return () => {};
  const handler = (e) => {
    if (e.data?.type === 'complaints-changed') callback(e.data);
  };
  ch.addEventListener('message', handler);
  return () => ch.removeEventListener('message', handler);
}
