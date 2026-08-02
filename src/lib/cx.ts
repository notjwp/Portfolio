/** Join class names, dropping falsy values. Local so we avoid a dependency. */
export const cx = (...parts: Array<string | false | null | undefined>): string =>
  parts.filter(Boolean).join(' ');
