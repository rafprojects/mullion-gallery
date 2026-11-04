import { useEffect, useId, type RefObject } from 'react';

/** What a tab needs from its dock panel: choosing it. */
interface DockTabPanelApi {
  setActive: () => void;
}

/**
 * Makes a dockview tab a real tab (P81-B, the frame batch, part 3d). Dockview draws each tab as a focusable div with no
 * role and no keys, and marks the group's chosen one with `dv-active-tab`. This gives its row the tablist role and the
 * settings tabs' behaviour: one tab stop on the chosen tab, the arrows (wrapping), Home and End moving focus, and Enter
 * or Space choosing. The group's content becomes the chosen tab's tabpanel, a tab stop as theirs are.
 *
 * `inner` is an element the tab renders; the tab's own element is the `.dv-tab` around it.
 */
export function useDockTabSemantics(inner: RefObject<HTMLElement | null>, api: DockTabPanelApi) {
  const id = useId();

  useEffect(() => {
    const tab = inner.current?.closest<HTMLElement>('.dv-tab');
    if (!tab) return;
    const tabId = `${id}-tab`;
    tab.id = tabId;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('data-mullion-focus', 'inset');

    const sync = () => {
      const chosen = tab.classList.contains('dv-active-tab');
      tab.setAttribute('aria-selected', String(chosen));
      tab.tabIndex = chosen ? 0 : -1;
      tab.parentElement?.setAttribute('role', 'tablist');
      const content = tab.closest('.dv-groupview')?.querySelector<HTMLElement>(':scope > .dv-content-container');
      if (chosen && content) {
        content.id ||= `${id}-panel`;
        content.setAttribute('role', 'tabpanel');
        content.setAttribute('aria-labelledby', tabId);
        // A tab stop, as the settings tabs' panels are; a dialog returns focus only to a tab stop, so it also lets focus
        // come back here after a control that goes as it acts, such as Add Slot.
        content.tabIndex = 0;
        tab.setAttribute('aria-controls', content.id);
      } else {
        tab.removeAttribute('aria-controls');
      }
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(tab, { attributes: true, attributeFilter: ['class'] });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target !== tab) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        api.setActive();
        return;
      }
      const tabs = [...(tab.parentElement?.querySelectorAll<HTMLElement>(':scope > .dv-tab') ?? [])];
      const at = tabs.indexOf(tab);
      const forward = getComputedStyle(tab).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
      const back = forward === 'ArrowRight' ? 'ArrowLeft' : 'ArrowRight';
      const next = e.key === forward ? tabs[(at + 1) % tabs.length]
        : e.key === back ? tabs[(at - 1 + tabs.length) % tabs.length]
          : e.key === 'Home' ? tabs[0]
            : e.key === 'End' ? tabs[tabs.length - 1]
              : undefined;
      if (!next) return;
      e.preventDefault();
      next.focus();
    };
    tab.addEventListener('keydown', onKeyDown);

    return () => {
      observer.disconnect();
      tab.removeEventListener('keydown', onKeyDown);
    };
  }, [inner, api, id]);
}
