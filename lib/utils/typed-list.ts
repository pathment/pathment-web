/** A list, plus what is typed in the box beside it but not added yet. */
export function withTyped(list: string[], typed: string): string[] {
  const text = typed.trim();
  return text && !list.includes(text) ? [...list, text] : list;
}
