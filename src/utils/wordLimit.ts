export const MAX_DESCRIPTION_WORDS = 300;

export function countWords(value: string) {
  return value.trim() ? value.trim().split(/\s+/).length : 0;
}
