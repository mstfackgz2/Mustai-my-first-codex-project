import { request } from "./apiClient";
import type { PlateDetection, PlatePayload, PlateRecord } from "../types/plate";

export const plateApi = {
  list(skip = 0, limit = 50) {
    return request<PlateRecord[]>(`/plate/records?skip=${skip}&limit=${limit}`);
  },

  create(payload: PlatePayload) {
    return request<PlateRecord>("/plate/records", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  update(id: number, payload: PlatePayload) {
    return request<PlateRecord>(`/plate/records/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  remove(id: number) {
    return request<PlateRecord>(`/plate/records/${id}`, {
      method: "DELETE",
    });
  },

  detect(imageData: string | null, imageName: string | null, plateHint?: string) {
    return request<PlateDetection>("/plate/detect", {
      method: "POST",
      body: JSON.stringify({
        image_data: imageData,
        image_name: imageName,
        ...(plateHint ? { plate_hint: plateHint } : {}),
      }),
    });
  },
};
