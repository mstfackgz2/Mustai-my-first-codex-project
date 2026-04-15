const API_BASE_URL = import.meta.env.VITE_API_URL?.trim() || "/api";

type ApiResponse<T> = {
  code: string;
  status: string;
  message: string;
  result: T;
};

export async function request<T>(path: string, init?: RequestInit) {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
      ...init,
    });
  } catch {
    throw new Error(
      "Backend baglantisi kurulamadi. FastAPI sunucusunun 127.0.0.1:8001 uzerinde calistigini kontrol et.",
    );
  }

  const rawBody = await response.text();
  let data: ApiResponse<T> | { detail?: string } | null = null;

  if (rawBody.trim()) {
    try {
      data = JSON.parse(rawBody) as ApiResponse<T> | { detail?: string };
    } catch {
      throw new Error(`Backend gecerli JSON donmedi. HTTP ${response.status}`);
    }
  }

  if (!response.ok) {
    if (data && "detail" in data && data.detail) {
      throw new Error(data.detail);
    }

    throw new Error(`Istek basarisiz oldu. HTTP ${response.status}`);
  }

  if (!data || !("result" in data)) {
    throw new Error("Backend bos veya beklenmeyen bir cevap dondu.");
  }

  return data.result;
}
