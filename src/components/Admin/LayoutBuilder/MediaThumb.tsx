import { useState } from 'react';
import { Box, Image } from '@/ui';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { BrandPlaceholder } from './CanvasChrome';

/**
 * A media thumbnail. One whose file fails, or that has none, shows the brand placeholder rather than the browser's
 * broken image (P81-B; designer, 2026-11-03, the builder pass §4.9).
 */
export function MediaThumb({ src, width, height, radius, onFail }: {
  src: string;
  width: number | string;
  height: number;
  radius?: number;
  /** Told when the file fails, so a list can ask whether the file behind a thumbnail is gone too. */
  onFail?: () => void;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (!src || failedSrc === src) {
    return (
      <Box style={{ width, height, flexShrink: 0, borderRadius: radius ?? 0, overflow: 'hidden' }}>
        <BrandPlaceholder size="thumb" />
      </Box>
    );
  }
  return (
    <Image src={src} alt="" width={width} height={height} radius={radius ?? 0} fit="cover" style={{ flexShrink: 0 }}
      onError={() => { setFailedSrc(src); onFail?.(); }} />
  );
}

setMullionDebugDisplayName(MediaThumb, 'LayoutBuilder:MediaThumb');
