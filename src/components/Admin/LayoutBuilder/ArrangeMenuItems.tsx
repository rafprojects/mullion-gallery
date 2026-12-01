import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Menu } from '@/ui';
import type { ArrangeSlots } from './arrangeSlots';

/** The align items, for Edit's Align submenu and the toolbar's menu (P81-B). */
export function AlignItems({ arrange }: { arrange: ArrangeSlots }) {
  return (
    <>
      {arrange.align.map((a) => (
        <Menu.Item key={a.key} leftSection={a.icon} onClick={a.run} disabled={!arrange.canAlign}>
          {a.label}
        </Menu.Item>
      ))}
    </>
  );
}

/** The distribute items; below three units they are disabled, and a line above them says why. */
export function DistributeItems({ arrange }: { arrange: ArrangeSlots }) {
  const { t } = useTranslation('mullion');
  const noteId = useId();
  const off = !arrange.canDistribute;
  return (
    <>
      {off && <Menu.Note id={noteId}>{t('lb_arrange_dist_note', 'Select three or more layers to distribute.')}</Menu.Note>}
      {arrange.distribute.map((a) => (
        <Menu.Item key={a.key} leftSection={a.icon} onClick={a.run} disabled={off} {...(off ? { 'aria-describedby': noteId } : {})}>
          {a.label}
        </Menu.Item>
      ))}
    </>
  );
}
