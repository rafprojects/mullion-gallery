import { describe, expect, it, vi } from 'vitest';

import { render } from '@/test/test-utils';

let capturedProps: Record<string, unknown> | undefined;

vi.mock('@/components/Admin/MediaAddModal', () => ({
  MediaAddModal: (props: Record<string, unknown>) => {
    capturedProps = props;
    return <div data-testid="media-add-modal-proxy" />;
  },
}));

import { AddExternalMediaModal } from './AddExternalMediaModal';

describe('AddExternalMediaModal', () => {
  it('opens the shared manage media modal on the modal layer, so it stacks by opening order', () => {
    capturedProps = undefined;

    render(
      <AddExternalMediaModal
        opened={true}
        onClose={vi.fn()}
        dropRef={{ current: null }}
        selectedFiles={[]}
        onSelectFiles={vi.fn()}
        previewUrl={null}
        uploadTitle=""
        onUploadTitleChange={vi.fn()}
        uploadCaption=""
        onUploadCaptionChange={vi.fn()}
        uploadProgresses={null}
        uploading={false}
        onUpload={vi.fn()}
        externalUrl=""
        onExternalUrlChange={vi.fn()}
        externalError={null}
        onFetchOEmbed={vi.fn()}
        externalLoading={false}
        onAddExternal={vi.fn()}
        externalPreview={null}
      />,
    );

    // [P81-A] Dialogs share the modal layer and a later one paints on top; 550 was a Mantine-era number.
    expect(capturedProps).toEqual(expect.objectContaining({ title: 'Manage Media' }));
    expect(capturedProps?.zIndex).toBeUndefined();
  });
});