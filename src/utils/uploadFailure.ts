import { UploadRequestError } from '@mullion/shared-utils';
import i18n from '@/i18n';
import { ApiError } from '@/services/http/HttpTransportImpl';

/** Why an upload request failed, and whether sending the same files again can work. */
export interface UploadFailure {
  retryable: boolean;
  reason: string;
}

function statusOf(err: unknown): number | null {
  if (err instanceof UploadRequestError || err instanceof ApiError) return err.status;
  // fetch rejects with a TypeError when the request got no response.
  if (err instanceof TypeError) return 0;
  return null;
}

/**
 * Sorts a failed upload request into one that can be retried and one that
 * cannot (P81-B; designer, 2026-11-03: Retry is offered only when retrying can
 * work). No response, a timeout, a rate limit and a server error can each go
 * the other way next time. A refusal will be refused again, and so may a
 * failure we cannot place: the files may have arrived, so it is not retried.
 */
export function classifyUploadError(err: unknown): UploadFailure {
  const t = i18n.t.bind(i18n);
  const status = statusOf(err);
  const message = err instanceof Error && err.message ? err.message : t('admin_upload_failed_generic', 'Upload failed.');
  if (status === 0) {
    return { retryable: true, reason: t('upload_connection_lost', 'The connection dropped before the upload finished.') };
  }
  if (status === 408 || status === 504) {
    return { retryable: true, reason: t('upload_timed_out', 'The server took too long to respond.') };
  }
  if (status !== null && (status === 429 || status >= 500)) return { retryable: true, reason: message };
  return { retryable: false, reason: message };
}
