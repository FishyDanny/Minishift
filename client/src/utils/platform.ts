// Shortcut labels are authored with the Mac glyph (⌘K, ⌘1) because that is
// how the design mockups show them, but the handlers accept Ctrl as well.
// Rendering ⌘ to a Windows or Linux user tells them to press a key their
// keyboard does not have, so swap in the modifier they actually use.

const isApplePlatform = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  // userAgentData is not in every browser yet; platform is deprecated but is
  // still the broadest signal, and userAgent covers the rest.
  const uaData = (
    navigator as Navigator & { userAgentData?: { platform?: string } }
  ).userAgentData;
  const platform = uaData?.platform ?? navigator.platform ?? '';
  return /mac|iphone|ipad|ipod/i.test(platform || navigator.userAgent);
};

/** The modifier key label for this platform: '⌘' on Apple, 'Ctrl' elsewhere. */
export const modifierKey = (): string => (isApplePlatform() ? '⌘' : 'Ctrl');

/**
 * Render an authored shortcut for the current platform.
 * '⌘K' becomes 'Ctrl K' on Windows and stays '⌘K' on a Mac.
 */
export const formatShortcut = (kbd: string): string => {
  if (!kbd) return kbd;
  if (isApplePlatform()) return kbd;
  return kbd.replace(/⌘\s*/g, 'Ctrl ');
};
