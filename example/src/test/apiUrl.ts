// Resolves a path the same way the ky client does, so handlers match real requests
export function apiUrl(path: string) {
  return new URL(path, import.meta.env.VITE_API_URL).href
}
