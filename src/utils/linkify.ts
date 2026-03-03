export function linkify(text: string): string {
  // convert bare URLs into markdown links so ReactMarkdown will render them clickable
  // simple regex matching http(s):// followed by non-whitespace
  return text.replace(/(https?:\/\/[^\s]+)/g, '[$1]($1)');
}
