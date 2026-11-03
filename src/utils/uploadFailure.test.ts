import { describe, expect, it } from 'vitest';
import { UploadRequestError } from '@mullion/shared-utils';
import { ApiError } from '@/services/http/HttpTransportImpl';
import { classifyUploadError } from './uploadFailure';

// [P81-B] Designer, 2026-11-03: Retry is offered only when retrying can work. A request that got no
// answer, or a server that may answer next time, can be sent again; a refusal will be refused again.
describe('classifyUploadError', () => {
  it('retries a request that got no response, from the batch upload or from fetch', () => {
    for (const err of [new UploadRequestError('Upload failed.', 0), new TypeError('Failed to fetch'), new ApiError('Request timed out after 30000ms', 0)]) {
      expect(classifyUploadError(err)).toEqual({ retryable: true, reason: 'The connection dropped before the upload finished.' });
    }
  });

  it('retries a timeout and a server that may answer next time, giving the reason', () => {
    expect(classifyUploadError(new UploadRequestError('Upload failed (status 504).', 504)))
      .toEqual({ retryable: true, reason: 'The server took too long to respond.' });
    expect(classifyUploadError(new UploadRequestError('Server error during upload. Please try again.', 500)))
      .toEqual({ retryable: true, reason: 'Server error during upload. Please try again.' });
    expect(classifyUploadError(new ApiError('Busy', 503)).retryable).toBe(true);
    expect(classifyUploadError(new ApiError('Slow down', 429)).retryable).toBe(true);
  });

  it('does not retry a refusal, and keeps the server message as the reason', () => {
    expect(classifyUploadError(new UploadRequestError('File too large for the server to accept.', 413)))
      .toEqual({ retryable: false, reason: 'File too large for the server to accept.' });
    expect(classifyUploadError(new ApiError('Permission denied.', 403)).retryable).toBe(false);
  });

  it('does not retry a failure it cannot place, since the files may have arrived', () => {
    expect(classifyUploadError(new Error('Invalid upload response.')))
      .toEqual({ retryable: false, reason: 'Invalid upload response.' });
  });
});
