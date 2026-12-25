export async function getHealth(): Promise<{ status: string; app: string }> {
  const response = await fetch("/api/health");
  if (!response.ok) throw new Error("API request failed");
  return response.json();
}