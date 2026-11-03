/**
 * [P81-A] The 44px touch band (designer, 2026-10-27; COLOR-SPEC rule 21).
 *
 * Under a coarse pointer every framework control's target reaches out to 44px
 * without changing what is drawn. Where two controls are closer than that,
 * each band stops at the midpoint between them, so neither takes the other's
 * taps, and no band reaches past the viewport or its scroll container, so a
 * band never widens the page.
 *
 * CSS cannot see a neighbour, so the bands are measured. Each root the
 * provider paints gets one manager while `(pointer: coarse)` matches: it
 * measures the root's controls once things settle, and writes each band's
 * four insets as custom properties on the element that draws it. The band is
 * that element's `::after` (in `base.css`); a field's band hangs from the
 * field's wrapper behind its row, because the row clips, and the manager
 * passes a tap on it to the field's control.
 */

import type { SheetRoot } from './sheets';

/** A box in viewport pixels, as `getBoundingClientRect` gives it. */
export interface BandBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface BandReach {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface BandControl {
  rect: BandBox;
  /** False for a neighbour that takes no band of its own: it still stops the others. */
  banded: boolean;
  /** The viewport, narrowed to the nearest scroll container. */
  bounds: BandBox;
}

/** Rule 21's floor: no band is capped below 24px, whatever its neighbours (designer, 2026-11-03). */
export const TARGET_FLOOR_PX = 24;

/** How far a band of the given size reaches on each side, kept inside its bounds. */
function grow({ rect, bounds }: BandControl, size: number): BandReach {
  const across = Math.max(0, (size - (rect.right - rect.left)) / 2);
  const down = Math.max(0, (size - (rect.bottom - rect.top)) / 2);
  return {
    left: Math.max(0, Math.min(across, rect.left - bounds.left)),
    right: Math.max(0, Math.min(across, bounds.right - rect.right)),
    top: Math.max(0, Math.min(down, rect.top - bounds.top)),
    bottom: Math.max(0, Math.min(down, bounds.bottom - rect.bottom)),
  };
}

/**
 * Each control's reach past its drawn box on each side, by the rule above. A
 * neighbour closer than the 24px floor allows still leaves the floor in place,
 * so the overlap shows in the tap walk as a layout to change, not a band to shrink.
 */
export function bandReaches(controls: readonly BandControl[], target: number): BandReach[] {
  const out = controls.map((control) => (control.banded ? grow(control, target) : { left: 0, right: 0, top: 0, bottom: 0 }));
  for (let i = 0; i < controls.length; i += 1) {
    for (let j = i + 1; j < controls.length; j += 1) {
      if (!controls[i]!.banded && !controls[j]!.banded) continue;
      const a = controls[i]!.rect;
      const b = controls[j]!.rect;
      const across = Math.max(b.left - a.right, a.left - b.right);
      const down = Math.max(b.top - a.bottom, a.top - b.bottom);
      // Overlapping drawn boxes are a layout matter; no band can part them.
      if (across < 0 && down < 0) continue;
      // Parting them along their wider separation keeps the most of both bands.
      if (across >= down) {
        const half = across / 2;
        if (b.left >= a.right) {
          out[i]!.right = Math.min(out[i]!.right, half);
          out[j]!.left = Math.min(out[j]!.left, half);
        } else {
          out[i]!.left = Math.min(out[i]!.left, half);
          out[j]!.right = Math.min(out[j]!.right, half);
        }
      } else {
        const half = down / 2;
        if (b.top >= a.bottom) {
          out[i]!.bottom = Math.min(out[i]!.bottom, half);
          out[j]!.top = Math.min(out[j]!.top, half);
        } else {
          out[i]!.top = Math.min(out[i]!.top, half);
          out[j]!.bottom = Math.min(out[j]!.bottom, half);
        }
      }
    }
  }
  return out.map((reach, i) => {
    if (!controls[i]!.banded) return reach;
    const floor = grow(controls[i]!, Math.min(target, TARGET_FLOOR_PX));
    return {
      left: Math.max(reach.left, floor.left),
      right: Math.max(reach.right, floor.right),
      top: Math.max(reach.top, floor.top),
      bottom: Math.max(reach.bottom, floor.bottom),
    };
  });
}

// ---------------------------------------------------------------------------
// The manager
// ---------------------------------------------------------------------------

export const COARSE_POINTER = '(pointer: coarse)';
export const TOUCH_TARGET_PX = 44;
export const BAND_ATTR = 'data-mullion-band';

/** Everything a finger can hit, framework or not: each one stops the bands near it. */
const TAPPABLE = [
  'button',
  'a[href]',
  'input:not([type="hidden"])',
  'select',
  'textarea',
  'summary',
  ...['button', 'link', 'tab', 'checkbox', 'switch', 'radio', 'slider', 'combobox', 'menuitem', 'menuitemradio', 'menuitemcheckbox', 'option', 'spinbutton'].map(
    (role) => `[role="${role}"]`,
  ),
].join(', ');

/** Top, right, bottom, left, as `inset` takes them; read by `touch.css`. */
const BAND_PROPS = ['--mullion-band-top', '--mullion-band-right', '--mullion-band-bottom', '--mullion-band-left'] as const;
const SETTLE_MS = 80;
/** A page that never stops changing is still measured this often. */
const MAX_WAIT_MS = 500;

interface Band {
  /** The element whose `::after` draws the band. */
  holder: HTMLElement;
  /** The box the band grows from. */
  measured: HTMLElement;
}

/**
 * The band a framework control takes. A field's controls share one band, on
 * the wrapper, grown from the row; a control whose visible box is its next
 * sibling (a chip) grows from that sibling.
 */
function bandFor(el: HTMLElement): Band | null {
  const row = el.closest<HTMLElement>('.mullion-field-control');
  if (row) {
    const field = row.closest<HTMLElement>('.mullion-field');
    return field ? { holder: field, measured: row } : null;
  }
  if (!el.matches(TAPPABLE)) return null;
  const flavour = el.getAttribute('data-mullion-focus');
  if (flavour === 'sibling' || flavour === 'sibling-inset') {
    const box = el.nextElementSibling;
    return box instanceof HTMLElement ? { holder: box, measured: box } : null;
  }
  return { holder: el, measured: el };
}

const toBox = (r: DOMRect): BandBox => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
const visible = (r: BandBox) => r.right - r.left >= 4 && r.bottom - r.top >= 4;

function composedParent(el: Element): Element | null {
  if (el.parentElement) return el.parentElement;
  const root = el.getRootNode();
  return root instanceof ShadowRoot ? root.host : null;
}

/** Hidden behind an open modal, or from everyone: such a control can be neither tapped nor covered. */
const shut = (el: Element) => el.closest('[aria-hidden="true"], [inert]') !== null;

/** Where a band may reach: the viewport, narrowed to every scroll container the control sits in. */
function boundsOf(el: Element, cache: Map<Element, BandBox | null>): BandBox {
  const root = document.documentElement;
  let bounds: BandBox = { left: 0, top: 0, right: root.clientWidth, bottom: window.innerHeight };
  for (let node = composedParent(el); node && node !== root; node = composedParent(node)) {
    let clip = cache.get(node);
    if (clip === undefined) {
      const cs = getComputedStyle(node);
      const scrolls = /(auto|scroll)/.test(`${cs.overflowX} ${cs.overflowY}`);
      clip = scrolls ? toBox(node.getBoundingClientRect()) : null;
      cache.set(node, clip);
    }
    if (clip) {
      bounds = {
        left: Math.max(bounds.left, clip.left),
        top: Math.max(bounds.top, clip.top),
        right: Math.min(bounds.right, clip.right),
        bottom: Math.min(bounds.bottom, clip.bottom),
      };
    }
  }
  return bounds;
}

interface Manager {
  count: number;
  release: () => void;
}

const managers = new Map<SheetRoot, Manager>();

/** The insets last written on each holder, so an unchanged band is not rewritten. */
const written = new WeakMap<HTMLElement, string>();

function measure(root: SheetRoot, current: Set<HTMLElement>): Set<HTMLElement> {
  const scrollers = new Map<Element, BandBox | null>();
  const bands = new Map<HTMLElement, Band>();
  for (const el of root.querySelectorAll<HTMLElement>('[data-mullion-focus]')) {
    const band = bandFor(el);
    if (band && !bands.has(band.holder) && !shut(band.measured)) bands.set(band.holder, band);
  }
  const banded = [...bands.values()].map((b) => ({ band: b, rect: toBox(b.measured.getBoundingClientRect()) })).filter((b) => visible(b.rect));
  const measuredEls = new Set(banded.map((b) => b.band.measured));

  // Every other tappable thing, outermost only, stops the bands near it.
  const others: Array<{ el: Element; rect: BandBox }> = [];
  for (const el of root.querySelectorAll(TAPPABLE)) {
    if (measuredEls.has(el as HTMLElement) || shut(el)) continue;
    if ([...measuredEls].some((m) => m.contains(el))) continue;
    const rect = toBox(el.getBoundingClientRect());
    if (visible(rect)) others.push({ el, rect });
  }
  const outer = others.filter((o) => !others.some((p) => p !== o && p.el.contains(o.el)));

  const controls: BandControl[] = [
    ...banded.map((b) => ({ rect: b.rect, banded: true, bounds: boundsOf(b.band.measured, scrollers) })),
    ...outer.map((o) => ({ rect: o.rect, banded: false, bounds: o.rect })),
  ];
  const reach = bandReaches(controls, TOUCH_TARGET_PX);

  const next = new Set<HTMLElement>();
  banded.forEach(({ band, rect }, i) => {
    const r = reach[i]!;
    const { holder } = band;
    const h = holder.getBoundingClientRect();
    // Insets from the holder's padding box, which is what positions its `::after`.
    const padLeft = h.left + holder.clientLeft;
    const padTop = h.top + holder.clientTop;
    const padRight = h.right - holder.clientLeft;
    const padBottom = h.bottom - holder.clientTop;
    const insets = [
      rect.top - r.top - padTop,
      padRight - (rect.right + r.right),
      padBottom - (rect.bottom + r.bottom),
      rect.left - r.left - padLeft,
    ].map((v) => `${Math.round(v * 2) / 2}px`);
    const key = insets.join(' ');
    if (written.get(holder) !== key) {
      BAND_PROPS.forEach((prop, k) => holder.style.setProperty(prop, insets[k]!));
      holder.setAttribute(BAND_ATTR, '');
      written.set(holder, key);
    }
    next.add(holder);
  });
  for (const holder of current) if (!next.has(holder)) clear(holder);
  return next;
}

function clear(holder: HTMLElement) {
  holder.removeAttribute(BAND_ATTR);
  for (const prop of BAND_PROPS) holder.style.removeProperty(prop);
  written.delete(holder);
}

/** A tap on a field's band, or on its wrapper's own space, reaches the field's control. */
function forwardFieldTap(event: Event) {
  const field = event.target;
  if (!(field instanceof HTMLElement) || !field.matches(`.mullion-field[${BAND_ATTR}]`)) return;
  const row = field.querySelector('.mullion-field-control');
  const input = row?.querySelector<HTMLElement>('input:not([type="hidden"]), textarea');
  if (input) {
    input.focus();
    return;
  }
  row?.querySelector<HTMLElement>('[role="combobox"], button')?.click();
}

function startManager(root: SheetRoot): () => void {
  const coarse = window.matchMedia?.(COARSE_POINTER);
  let holders = new Set<HTMLElement>();
  let timer = 0;
  let pendingSince = 0;
  let stop: (() => void) | null = null;

  const run = () => {
    timer = 0;
    pendingSince = 0;
    holders = measure(root, holders);
  };
  // Measure once changes pause, but no later than MAX_WAIT_MS after the first of them.
  const schedule = () => {
    const now = performance.now();
    if (!pendingSince) pendingSince = now;
    if (timer) window.clearTimeout(timer);
    timer = window.setTimeout(run, Math.max(0, Math.min(SETTLE_MS, MAX_WAIT_MS - (now - pendingSince))));
  };

  const begin = () => {
    const observer = new MutationObserver(schedule);
    observer.observe(root, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['class', 'hidden', 'aria-hidden', 'inert', 'open', 'disabled', 'data-open', 'data-closed', 'data-panel-open', 'data-active', 'data-selected'],
    });
    const settled: Array<[EventTarget, string]> = [
      [root, 'transitionend'],
      [root, 'animationend'],
      [root, 'scroll'],
      [window, 'resize'],
      [window, 'scroll'],
    ];
    for (const [target, type] of settled) target.addEventListener(type, schedule, { capture: true, passive: true });
    root.addEventListener('click', forwardFieldTap);
    schedule();
    return () => {
      observer.disconnect();
      for (const [target, type] of settled) target.removeEventListener(type, schedule, { capture: true });
      root.removeEventListener('click', forwardFieldTap);
      if (timer) window.clearTimeout(timer);
      timer = 0;
      pendingSince = 0;
      for (const holder of holders) clear(holder);
      holders = new Set();
    };
  };

  const sync = () => {
    if (coarse?.matches && !stop) stop = begin();
    else if (!coarse?.matches && stop) {
      stop();
      stop = null;
    }
  };
  coarse?.addEventListener?.('change', sync);
  sync();
  return () => {
    coarse?.removeEventListener?.('change', sync);
    stop?.();
    stop = null;
  };
}

/**
 * Give a root its bands. Reference counted per root, as `adoptUiStyles` is, so
 * nested providers sharing a tree run one manager. The returned function
 * releases this caller's reference and is safe to call twice.
 */
export function attachTouchBands(root: SheetRoot): () => void {
  let manager = managers.get(root);
  if (!manager) {
    manager = { count: 0, release: startManager(root) };
    managers.set(root, manager);
  }
  manager.count += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    const current = managers.get(root);
    if (!current) return;
    current.count -= 1;
    if (current.count > 0) return;
    managers.delete(root);
    current.release();
  };
}
