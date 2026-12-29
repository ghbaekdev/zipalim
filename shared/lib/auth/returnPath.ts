export const accountPath = '/my-page';

const allowedPage =
  /^\/(?:about|articles(?:\/[a-z0-9-]+)?|benefits(?:\/(?:raw|personalized))?|calendar|contact|guide|housing(?:\/sales\/[0-9]+|\/[a-z0-9-]+)?|map|my-page(?:\/conditions)?|privacy|terms)?$/;
const invalidCharacter = /[\\\p{Cc}]/u;
const internalOrigin = 'https://internal.invalid';

export function getReturnPath(value: unknown) {
  if (typeof value !== 'string' || value.length > 2048 || invalidCharacter.test(value)) {
    return accountPath;
  }

  const [path] = value.split(/[?#]/, 1);
  if (!allowedPage.test(path)) return accountPath;

  return new URL(value, internalOrigin).href.slice(internalOrigin.length);
}
