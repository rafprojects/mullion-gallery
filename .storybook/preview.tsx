import React from 'react';
import type { Preview } from '@storybook/react-vite';
import { MullionProvider } from '../src/ui';

/**
 * Every story renders under `MullionProvider`: the framework's components read `--mullion-*` tokens and its own
 * stylesheet. [P81-C] The second branch, Mantine's provider for stories that still rendered Mantine components, went
 * with the last of them; the `mullion` parameter that chose between the two has no meaning left.
 */
const preview: Preview = {
  globalTypes: {
    mullionTheme: {
      description: 'Framework theme',
      defaultValue: 'default-dark',
      toolbar: {
        title: 'Theme',
        icon: 'paintbrush',
        items: ['default-dark', 'default-light', 'tokyo-night', 'github-light', 'high-contrast'],
        dynamicTitle: true,
      },
    },
  },
  decorators: [
    (Story, context) => {
      const body = (
        <div style={{ padding: 16 }}>
          <Story />
        </div>
      );
      return (
        <MullionProvider theme={context.globals.mullionTheme as string} scope="document">
          {body}
        </MullionProvider>
      );
    },
  ],
  parameters: {
    layout: 'padded',
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } },
  },
};

export default preview;
