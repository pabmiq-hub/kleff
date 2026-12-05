// Marks requests created in-process by trusted server code (cron dispatchers),
// so a ported handler can skip the admin-session check. An HTTP caller can
// never produce a marked request: membership is by object identity.
// The set lives on globalThis so duplicated module instances still share it.
const KEY = Symbol.for("kleff.kon.internalCalls");
const store = globalThis as unknown as Record<symbol, WeakSet<Request> | undefined>;
const trusted: WeakSet<Request> = (store[KEY] ??= new WeakSet<Request>());

export function markInternalCall(req: Request): Request {
  trusted.add(req);
  return req;
}

export function isInternalCall(req: Request): boolean {
  return trusted.has(req);
}
