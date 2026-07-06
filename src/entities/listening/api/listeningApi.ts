import { apiFetch } from "../../../shared/api/client";
import type { ListeningPlayDetail, ListeningPlayItem } from "../model/types";

async function readErrorMessage(response: Response, fallback: string) {
  const text = await response.text().catch(() => "");
  if (!text) return fallback;
  try {
    const data = JSON.parse(text) as { message?: string };
    return data.message || fallback;
  } catch {
    return fallback;
  }
}

export async function fetchListeningList(apiUrl: string, token: string) {
  const response = await apiFetch(`${apiUrl}/api/listening-play`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(await readErrorMessage(response, `듣기 자료를 불러오지 못했습니다 (HTTP ${response.status})`));
  }
  return (await response.json()) as ListeningPlayItem[];
}

export async function fetchListeningDetail(apiUrl: string, token: string, id: string) {
  const response = await apiFetch(`${apiUrl}/api/listening-play/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(await readErrorMessage(response, `듣기 자료를 불러오지 못했습니다 (HTTP ${response.status})`));
  }
  return (await response.json()) as ListeningPlayDetail;
}

export async function fetchTurnSpeech(apiUrl: string, token: string, text: string, voice: string) {
  const response = await apiFetch(`${apiUrl}/api/ai/speech`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ text, voice }),
  });
  if (!response.ok) {
    throw new Error(await readErrorMessage(response, `음성을 불러오지 못했습니다 (HTTP ${response.status})`));
  }
  return response.blob();
}
