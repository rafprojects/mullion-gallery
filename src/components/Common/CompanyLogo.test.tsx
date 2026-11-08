import { describe, it, expect } from 'vitest';
import { render } from '../../test/test-utils';
import { CompanyLogo } from './CompanyLogo';

describe('CompanyLogo', () => {
  it('draws nothing for a company with no logo', () => {
    const { container } = render(<CompanyLogo logo="" companyName="Acme" />);
    expect(container.querySelector('span, img')).toBeNull();
  });

  it('draws a logo given as a URL, named by its company', () => {
    const { getByRole } = render(<CompanyLogo logo="https://example.com/acme.png" companyName="Acme" />);
    expect(getByRole('img', { name: 'Acme' })).toHaveAttribute('src', 'https://example.com/acme.png');
  });
});
