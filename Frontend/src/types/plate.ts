export type PlateStatus = "Onaylandi" | "Incelemede" | "Kara Liste";

export type PlateRecord = {
  id: number;
  plate: string;
  owner: string;
  location: string;
  status: PlateStatus;
  note: string;
  image_name: string | null;
  image_data: string | null;
  confidence: number;
  timestamp: string;
};

export type PlateDetection = {
  plate: string;
  confidence: number;
  detector_source: string;
  bounding_box: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  image_name?: string | null;
};

export type PlatePayload = {
  plate: string;
  owner: string;
  location: string;
  status: PlateStatus;
  note: string;
  image_name: string | null;
  image_data: string | null;
  confidence: number;
};
