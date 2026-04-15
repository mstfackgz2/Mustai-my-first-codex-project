export type TextRecord = {
  id: number;
  text: string;
  label: string | null;
};

export type AnalyzeResult = {
  sentiment: string;
  score: number;
};

export type ApiResponse<T> = {
  code: string;
  status: string;
  message: string;
  result: T;
};
