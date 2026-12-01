/**
 * P81-L, H2: the service worker serves signed-out visitors its kept copy of the campaign lists at once. A change made
 * while signed in skipped that copy, so after signing out the same browser showed a campaign as it was before the
 * change, private or hidden or not, until a hard reload. Any change made through the plugin's API now clears the copy.
 *
 * Unlike swMeta.test.ts, this runs public/sw.js itself, in a stub service worker global.
 */
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const SOURCE = readFileSync(resolve(__dirname, '../../public/sw.js'), 'utf8');
const ORIGIN = 'https://wordpress.lan';

function loadWorker() {
  const listeners: Record<string, (event: unknown) => void> = {};
  const self = {
    location: { origin: ORIGIN },
    clients: { claim: vi.fn() },
    skipWaiting: vi.fn(),
    addEventListener: (type: string, fn: (event: unknown) => void) => { listeners[type] = fn; },
  };
  const caches = { delete: vi.fn(async () => true), open: vi.fn(), keys: vi.fn(async () => []), match: vi.fn() };
  const fetchStub = vi.fn();
  new Function('self', 'caches', 'fetch', SOURCE)(self, caches, fetchStub);

  const send = (method: string, path: string) => {
    const waits: Promise<unknown>[] = [];
    const event = {
      request: new Request(`${ORIGIN}${path}`, { method, ...(method === 'GET' ? {} : { body: '{}' }) }),
      respondWith: vi.fn(),
      waitUntil: (p: Promise<unknown>) => { waits.push(p); },
    };
    listeners.fetch!(event);
    return { event, settled: Promise.all(waits) };
  };
  return { caches, send };
}

describe('the service worker, on a change made through the API', () => {
  it.each([
    ['PUT', '/wp-json/mullion-gallery/v1/campaigns/5'],
    ['POST', '/wp-json/mullion-gallery/v1/campaigns'],
    ['DELETE', '/wp-json/mullion-gallery/v1/campaigns/5'],
    ['POST', '/?rest_route=/mullion-gallery/v1/campaigns/5/archive'],
  ])('%s %s clears the lists kept for signed-out visitors', async (method, path) => {
    const { caches, send } = loadWorker();
    const { event, settled } = send(method, path);
    await settled;
    expect(caches.delete).toHaveBeenCalledWith('mullion-meta-v1');
    // The request itself still goes to the network untouched.
    expect(event.respondWith).not.toHaveBeenCalled();
  });

  it('leaves them for a read, and for a change to another plugin', async () => {
    const { caches, send } = loadWorker();
    await send('POST', '/wp-json/other-plugin/v1/things').settled;
    expect(caches.delete).not.toHaveBeenCalled();
  });
});
