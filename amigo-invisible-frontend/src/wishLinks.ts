export type WishPart = { text: string; href?: string };

export function wishParts(text: string): WishPart[] {
  return text.split(/(\s+)/).flatMap((part) => {
    if (!part || /^\s+$/.test(part)) return part ? [{ text: part }] : [];
    const prefix = part.match(/^[([{]*/)?.[0] ?? '';
    const candidate = part.slice(prefix.length);
    const suffix = candidate.match(/[.,!?;:)}\]]*$/)?.[0] ?? '';
    const address = suffix ? candidate.slice(0, -suffix.length) : candidate;
    const hasScheme = /^https?:\/\//i.test(address);
    if (!hasScheme && !/^(?:[\p{L}\p{N}-]+\.)+[\p{L}]{2,}(?::\d+)?(?:[/?#].*)?$/u.test(address)) return [{ text: part }];
    try {
      const url = new URL(hasScheme ? address : `https://${address}`);
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return [{ text: part }];
      return [...(prefix ? [{ text: prefix }] : []), { text: address, href: url.href }, ...(suffix ? [{ text: suffix }] : [])];
    } catch {
      return [{ text: part }];
    }
  });
}
