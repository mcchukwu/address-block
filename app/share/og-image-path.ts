const ADDRESS_IMAGE_PREFIX = "/og-image/";
const ADDRESS_IMAGE_PATTERN = /^\/og-image\/([^/]+)\.png$/;

export function addressImagePath(words: string): string {
  return `${ADDRESS_IMAGE_PREFIX}${encodeURIComponent(words)}.png`;
}

/** Returns the encoded code from an image path, or null for any other path. */
export function addressImageCode(pathname: string): string | null {
  const match = ADDRESS_IMAGE_PATTERN.exec(pathname);
  if (match === null) {
    return null;
  }
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}
