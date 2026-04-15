import { request } from "./apiClient";
import type { AnalyzeResult, TextRecord } from "../types/text";

export const textApi = {
  list(skip = 0, limit = 50) {
    return request<TextRecord[]>(`/text/get?skip=${skip}&limit=${limit}`);
  },

  getById(id: number) {
    return request<TextRecord>(`/text/get/${id}`);
  },

  create(text: string) {
    return request<TextRecord>("/text/create", {
      method: "POST",
      body: JSON.stringify({ text }),
    });
  },

  update(id: number, text: string) {
    return request<TextRecord>("/text/update", {
      method: "PATCH",
      body: JSON.stringify({ id, text }),
    });
  },

  remove(id: number) {
    return request<TextRecord>(`/text/delete/${id}`, {
      method: "DELETE",
    });
  },

  analyze(text: string) {
    return request<AnalyzeResult>("/text/analyze", {
      method: "POST",
      body: JSON.stringify({ text }),
    });
  },
};
