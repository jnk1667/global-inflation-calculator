const jsonCache = new Map<string, Promise<unknown>>()

export function fetchChartJson<T>(url: string): Promise<T> {
  const cached = jsonCache.get(url)
  if (cached) return cached as Promise<T>

  const request = fetch(url).then(async (response) => {
    if (!response.ok) {
      jsonCache.delete(url)
      throw new Error(`Failed to load ${url}`)
    }
    return response.json() as Promise<T>
  })

  jsonCache.set(url, request)
  return request
}
