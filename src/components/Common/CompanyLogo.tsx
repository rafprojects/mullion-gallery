import { Image } from '@/ui';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';

interface CompanyLogoProps {
  logo: string;
  companyName: string;
  size?: number;
}

const URL_PATTERN = /^(https?:\/\/|\/|data:)/i;

export function CompanyLogo({ logo, companyName, size = 20 }: CompanyLogoProps) {
  if (!logo) return null;
  if (URL_PATTERN.test(logo)) {
    return <Image src={logo} alt={companyName} width={size} height={size} fit="contain" />;
  }
  return <span>{logo}</span>;
}

setMullionDebugDisplayName(CompanyLogo, 'CompanyLogo');