/**
 * P81-I, I17: an anchored popup portals into its trigger's root, worked out when the trigger mounts. Dockview builds a
 * panel before attaching it, so the Layout Builder's panels mounted their triggers detached: the root was then neither
 * a scope element nor a shadow root, the popup fell back to the page's body, and the builder covered its menus.
 */
import { describe, it, expect } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useAnchorContainer } from '../components/anchor';

describe('useAnchorContainer', () => {
  it('resolves an attached trigger at once, in its shadow root', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = host.attachShadow({ mode: 'open' });
    const trigger = document.createElement('button');
    root.append(trigger);
    const { result } = renderHook(() => useAnchorContainer());
    act(() => result.current.anchorRef(trigger));
    expect(result.current.container).toBe(root);
    host.remove();
  });

  it('waits for a trigger mounted detached, and resolves the root it is attached to', async () => {
    const panel = document.createElement('div');
    const trigger = document.createElement('button');
    panel.append(trigger);
    const { result } = renderHook(() => useAnchorContainer());
    act(() => result.current.anchorRef(trigger));
    expect(result.current.container, 'not the body while detached').toBeNull();

    const host = document.createElement('div');
    document.body.append(host);
    const root = host.attachShadow({ mode: 'open' });
    root.append(panel);
    await waitFor(() => expect(result.current.container).toBe(root));
    host.remove();
  });
});
