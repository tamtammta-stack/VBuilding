/**
 * Shared plumbing for the resource modules in this folder.
 *
 * Every resource function returns the payload, never the axios response, so screens never touch
 * `response.data` and never see axios at all.
 */

/** Unwraps an axios response to its body. */
export const body = (response) => response.data;

/** Unwraps an ABP `ListResultDto` / `PagedResultDto` to a plain array. */
export const items = (response) => response.data.items ?? [];

/** Drops keys whose value is `''`, `null` or `undefined` so they never reach the query string. */
export function queryParams(source) {
  return Object.fromEntries(
    Object.entries(source).filter(
      ([, value]) => value !== '' && value !== null && value !== undefined,
    ),
  );
}

/**
 * Saves a blob response under `fileName`. Kept here because three screens download reports and
 * templates, and each of them used to repeat the same object-URL dance.
 */
export function saveBlob(response, fileName) {
  const url = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/**
 * With `responseType: 'blob'` an error body arrives as a Blob too, so the ABP message has to be
 * read out of it before it can be displayed. Rethrows a plain `Error` carrying that message.
 */
export async function rethrowBlobError(error) {
  if (error.response?.data instanceof Blob) {
    try {
      const parsed = JSON.parse(await error.response.data.text());
      throw new Error(parsed?.error?.message ?? error.message);
    } catch (parseError) {
      throw parseError instanceof SyntaxError ? error : parseError;
    }
  }
  throw error;
}
