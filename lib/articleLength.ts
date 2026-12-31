export function articleLength(content: string) {
  return Array.from(content.replace(/\s/gu, '')).length;
}
