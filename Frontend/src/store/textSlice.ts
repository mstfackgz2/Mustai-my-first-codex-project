import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { textApi } from "../services/textApi";
import type { AnalyzeResult, TextRecord } from "../types/text";

type TextState = {
  records: TextRecord[];
  selectedRecord: TextRecord | null;
  analysis: AnalyzeResult | null;
  loading: boolean;
  saving: boolean;
  analyzing: boolean;
  error: string | null;
};

const initialState: TextState = {
  records: [],
  selectedRecord: null,
  analysis: null,
  loading: false,
  saving: false,
  analyzing: false,
  error: null,
};

export const fetchTexts = createAsyncThunk("text/fetchTexts", async () => {
  return textApi.list();
});

export const createText = createAsyncThunk("text/createText", async (text: string) => {
  return textApi.create(text);
});

export const updateText = createAsyncThunk(
  "text/updateText",
  async ({ id, text }: { id: number; text: string }) => {
    return textApi.update(id, text);
  },
);

export const deleteText = createAsyncThunk("text/deleteText", async (id: number) => {
  await textApi.remove(id);
  return id;
});

export const analyzeText = createAsyncThunk("text/analyzeText", async (text: string) => {
  return textApi.analyze(text);
});

const textSlice = createSlice({
  name: "text",
  initialState,
  reducers: {
    selectRecord(state, action: { payload: TextRecord | null }) {
      state.selectedRecord = action.payload;
      state.analysis = action.payload?.label
        ? { sentiment: action.payload.label, score: 0 }
        : null;
    },
    clearSelection(state) {
      state.selectedRecord = null;
      state.analysis = null;
    },
    clearError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTexts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTexts.fulfilled, (state, action) => {
        state.loading = false;
        state.records = action.payload;
      })
      .addCase(fetchTexts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Kayitlar yuklenemedi.";
      })
      .addCase(createText.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createText.fulfilled, (state, action) => {
        state.saving = false;
        state.records = [action.payload, ...state.records];
        state.selectedRecord = action.payload;
        state.analysis = action.payload.label
          ? { sentiment: action.payload.label, score: 0 }
          : state.analysis;
      })
      .addCase(createText.rejected, (state, action) => {
        state.saving = false;
        state.error = action.error.message || "Kayit olusturulamadi.";
      })
      .addCase(updateText.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateText.fulfilled, (state, action) => {
        state.saving = false;
        state.records = state.records.map((record) =>
          record.id === action.payload.id ? action.payload : record,
        );
        state.selectedRecord = action.payload;
        state.analysis = action.payload.label
          ? { sentiment: action.payload.label, score: 0 }
          : state.analysis;
      })
      .addCase(updateText.rejected, (state, action) => {
        state.saving = false;
        state.error = action.error.message || "Kayit guncellenemedi.";
      })
      .addCase(deleteText.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(deleteText.fulfilled, (state, action) => {
        state.saving = false;
        state.records = state.records.filter((record) => record.id !== action.payload);
        if (state.selectedRecord?.id === action.payload) {
          state.selectedRecord = null;
          state.analysis = null;
        }
      })
      .addCase(deleteText.rejected, (state, action) => {
        state.saving = false;
        state.error = action.error.message || "Kayit silinemedi.";
      })
      .addCase(analyzeText.pending, (state) => {
        state.analyzing = true;
        state.error = null;
      })
      .addCase(analyzeText.fulfilled, (state, action) => {
        state.analyzing = false;
        state.analysis = action.payload;
      })
      .addCase(analyzeText.rejected, (state, action) => {
        state.analyzing = false;
        state.error = action.error.message || "Analiz tamamlanamadi.";
      });
  },
});

export const { clearError, clearSelection, selectRecord } = textSlice.actions;
export default textSlice.reducer;
