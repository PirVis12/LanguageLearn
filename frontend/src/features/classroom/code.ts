/** In two parts, which are easier to read aloud and to type. The API accepts it both ways. */
export function showCode(code: string) {
  return `${code.slice(0, 4)}-${code.slice(4)}`
}
