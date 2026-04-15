import { useEffect, useMemo, useState } from "react";
import { notifications } from "@mantine/notifications";
import {
  IconBrain,
  IconEdit,
  IconMoodSearch,
  IconSearch,
  IconSparkles,
  IconTrash,
} from "@tabler/icons-react";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import {
  analyzeText,
  clearError,
  clearSelection,
  createText,
  deleteText,
  fetchTexts,
  selectRecord,
  updateText,
} from "../store/textSlice";
import type { TextRecord } from "../types/text";

function TextService() {
  const dispatch = useAppDispatch();
  const { records, selectedRecord, analysis, loading, saving, analyzing, error } =
    useAppSelector((state) => state.text);
  const [searchTerm, setSearchTerm] = useState("");
  const [textValue, setTextValue] = useState("");

  useEffect(() => {
    void dispatch(fetchTexts());
  }, [dispatch]);

  useEffect(() => {
    if (!error) {
      return;
    }

    notifications.show({
      color: "red",
      title: "Servis hatasi",
      message: error,
    });
  }, [error]);

  const filteredRecords = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return records.filter(
      (record) =>
        !query ||
        record.text.toLowerCase().includes(query) ||
        (record.label ?? "").toLowerCase().includes(query),
    );
  }, [records, searchTerm]);

  const resetForm = () => {
    setTextValue("");
    dispatch(clearSelection());
  };

  const handleSelectRecord = (record: TextRecord) => {
    setTextValue(record.text);
    dispatch(selectRecord(record));
  };

  const handleSave = async () => {
    const nextText = textValue.trim();

    if (!nextText) {
      notifications.show({
        color: "yellow",
        title: "Eksik alan",
        message: "Metin alani zorunludur.",
      });
      return;
    }

    try {
      if (selectedRecord) {
        await dispatch(updateText({ id: selectedRecord.id, text: nextText })).unwrap();
        notifications.show({
          color: "teal",
          title: "Kayit guncellendi",
          message: "Metin backend uzerinden guncellendi.",
        });
      } else {
        await dispatch(createText(nextText)).unwrap();
        notifications.show({
          color: "teal",
          title: "Kayit olusturuldu",
          message: "Metin backend'e kaydedildi.",
        });
      }

      resetForm();
      void dispatch(fetchTexts());
    } catch (caughtError) {
      const message =
        caughtError instanceof Error ? caughtError.message : "Kayit islemi basarisiz oldu.";

      notifications.show({
        color: "red",
        title: "Kaydetme hatasi",
        message,
      });
    }
  };

  const handleAnalyze = async () => {
    const nextText = textValue.trim();

    if (!nextText) {
      notifications.show({
        color: "yellow",
        title: "Eksik alan",
        message: "Analiz icin once metin gir.",
      });
      return;
    }

    try {
      await dispatch(analyzeText(nextText)).unwrap();
      notifications.show({
        color: "teal",
        title: "Analiz tamamlandi",
        message: "Duygu etiketi backend modeli ile uretildi.",
      });
    } catch (caughtError) {
      const message =
        caughtError instanceof Error ? caughtError.message : "Analiz tamamlanamadi.";

      notifications.show({
        color: "red",
        title: "Analiz hatasi",
        message,
      });
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await dispatch(deleteText(id)).unwrap();

      notifications.show({
        color: "teal",
        title: "Kayit silindi",
        message: "Kayit backend'den kaldirildi.",
      });
    } catch (caughtError) {
      const message =
        caughtError instanceof Error ? caughtError.message : "Kayit silinemedi.";

      notifications.show({
        color: "red",
        title: "Silme hatasi",
        message,
      });
    }
  };

  return (
    <section className="relative overflow-hidden px-4 pb-12 pt-8 md:px-8 md:pb-20 md:pt-10">
      <div className="absolute left-[-5rem] top-24 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl" />
      <div className="absolute right-[-6rem] top-10 h-96 w-96 rounded-full bg-amber-400/10 blur-3xl" />

      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <div className="grid gap-6 xl:grid-cols-[1.08fr_0.92fr]">
          <div className="rounded-[2rem] border border-white/10 bg-[linear-gradient(135deg,rgba(15,23,42,0.94),rgba(30,41,59,0.82))] p-8 shadow-[0_30px_120px_rgba(2,6,23,0.45)]">
            <div className="inline-flex rounded-full border border-cyan-300/20 bg-cyan-300/8 px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-cyan-100">
              Text Insight Desk
            </div>

            <h1 className="mt-5 max-w-3xl font-['Space_Grotesk'] text-4xl font-semibold text-white md:text-5xl">
              Metni analiz et, etiketle ve CRUD kayitlarini tek panelden yonet.
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-300 md:text-base">
              Bu ekran mevcut plaka servisi diliyle ayni tasarim sistemini kullanir. Metin
              analizi backend'e gider, sonuc operator panelinde gorulur ve kayitlar listede
              tutulur.
            </p>

            <div className="mt-8 grid gap-4 md:grid-cols-3">
              <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
                <div className="text-xs uppercase tracking-[0.24em] text-slate-400">
                  Kayit Sayisi
                </div>
                <div className="mt-3 font-['Space_Grotesk'] text-3xl font-semibold text-white">
                  {records.length}
                </div>
                <div className="mt-1 text-sm text-slate-400">Veritabani kayitlari</div>
              </div>
              <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
                <div className="text-xs uppercase tracking-[0.24em] text-slate-400">
                  Son Etiket
                </div>
                <div className="mt-3 font-['Space_Grotesk'] text-3xl font-semibold text-white">
                  {analysis?.sentiment || selectedRecord?.label || "-"}
                </div>
                <div className="mt-1 text-sm text-slate-400">Analiz sonucu</div>
              </div>
              <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
                <div className="text-xs uppercase tracking-[0.24em] text-slate-400">
                  Guven
                </div>
                <div className="mt-3 font-['Space_Grotesk'] text-3xl font-semibold text-white">
                  {analysis ? `%${(analysis.score * 100).toFixed(1)}` : "-"}
                </div>
                <div className="mt-1 text-sm text-slate-400">Model skoru</div>
              </div>
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/10 bg-white/6 p-6 shadow-[0_25px_100px_rgba(2,6,23,0.35)] backdrop-blur-xl">
            <div className="flex items-center gap-3 text-slate-100">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-300/12 text-amber-200">
                <IconMoodSearch size={24} />
              </div>
              <div>
                <h2 className="font-['Space_Grotesk'] text-2xl font-semibold">Akis Ozet</h2>
                <p className="text-sm text-slate-400">Analiz ve kayit mantigi</p>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              {[
                "1. Operator metni forma girer veya mevcut kaydi secer.",
                "2. Analiz butonu backend modelini cagirir ve etiket ile skor dondurur.",
                "3. Sonuc dogrulanir ve kayit CRUD listesine eklenir ya da guncellenir.",
                "4. Kayitlar filtrelenebilir, duzenlenebilir ve silinebilir.",
              ].map((step) => (
                <div
                  key={step}
                  className="rounded-2xl border border-white/10 bg-slate-950/35 px-4 py-4 text-sm leading-7 text-slate-300"
                >
                  {step}
                </div>
              ))}
            </div>
          </div>
        </div>

        {error ? (
          <div className="rounded-[1.75rem] border border-rose-400/30 bg-rose-400/10 px-5 py-4 text-sm text-rose-100">
            <div className="font-semibold">Servis hatasi</div>
            <div className="mt-1">{error}</div>
            <button
              type="button"
              onClick={() => {
                dispatch(clearError());
                void dispatch(fetchTexts());
              }}
              className="mt-4 rounded-full border border-rose-300/30 bg-rose-300/10 px-4 py-2 font-semibold text-rose-50 transition hover:bg-rose-300/20"
            >
              Tekrar dene
            </button>
          </div>
        ) : null}

        <div className="grid gap-6 2xl:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-[2rem] border border-white/10 bg-slate-950/60 p-6 shadow-[0_20px_70px_rgba(2,6,23,0.35)]">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-300/12 text-cyan-100">
                <IconBrain size={24} />
              </div>
              <div>
                <h2 className="font-['Space_Grotesk'] text-2xl font-semibold text-white">
                  Analiz Formu
                </h2>
                <p className="text-sm text-slate-400">
                  {selectedRecord ? `Kayit #${selectedRecord.id} duzenleniyor` : "Yeni metin hazirla"}
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-4">
              <label className="grid gap-2">
                <span className="text-sm font-medium text-slate-300">Metin</span>
                <textarea
                  value={textValue}
                  onChange={(event) => setTextValue(event.target.value)}
                  placeholder="Analiz etmek veya kaydetmek istedigin metni gir."
                  rows={12}
                  className="rounded-[1.5rem] border border-white/10 bg-slate-950/60 px-4 py-4 text-sm leading-7 text-white outline-none transition focus:border-cyan-300/60"
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-slate-950/55 p-4">
                  <div className="text-xs uppercase tracking-[0.22em] text-slate-500">
                    Duygu Etiketi
                  </div>
                  <div className="mt-2 font-['Space_Grotesk'] text-2xl font-semibold text-white">
                    {analysis?.sentiment || selectedRecord?.label || "Henuz yok"}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-slate-950/55 p-4">
                  <div className="text-xs uppercase tracking-[0.22em] text-slate-500">
                    Guven Skoru
                  </div>
                  <div className="mt-2 font-['Space_Grotesk'] text-2xl font-semibold text-white">
                    {analysis ? `%${(analysis.score * 100).toFixed(1)}` : "-"}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => void handleAnalyze()}
                  disabled={analyzing}
                  className="inline-flex items-center gap-2 rounded-full bg-cyan-300 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <IconSparkles size={18} />
                  {analyzing ? "Analiz ediliyor..." : "Metni analiz et"}
                </button>
                <button
                  type="button"
                  onClick={() => void handleSave()}
                  disabled={saving}
                  className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {saving ? "Kaydediliyor..." : selectedRecord ? "Kaydi guncelle" : "Yeni kayit olustur"}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-full border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-100 transition hover:bg-white/10"
                >
                  Formu temizle
                </button>
                {selectedRecord ? (
                  <button
                    type="button"
                    onClick={() => void handleDelete(selectedRecord.id)}
                    disabled={saving}
                    className="rounded-full border border-rose-400/20 bg-rose-400/10 px-5 py-3 text-sm font-semibold text-rose-100 transition hover:bg-rose-400/18 disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    Kaydi sil
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/10 bg-white/6 p-6 shadow-[0_20px_70px_rgba(2,6,23,0.35)] backdrop-blur-xl">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-['Space_Grotesk'] text-2xl font-semibold text-white">
                  CRUD Kayitlari
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Metin ve etiket alanlari uzerinden arama yapabilirsin.
                </p>
              </div>
              <div className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs uppercase tracking-[0.24em] text-slate-300">
                {loading ? "..." : `${filteredRecords.length} satir`}
              </div>
            </div>

            <div className="mt-5 flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <IconSearch size={18} className="text-slate-500" />
              <input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Metin veya etiket ara"
                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
              />
            </div>

            <div className="mt-5 space-y-3">
              {loading ? (
                <div className="rounded-[1.5rem] border border-dashed border-white/15 p-6 text-sm text-slate-400">
                  Kayitlar yukleniyor...
                </div>
              ) : filteredRecords.length === 0 ? (
                <div className="rounded-[1.5rem] border border-dashed border-white/15 p-6 text-sm text-slate-400">
                  Kayit bulunamadi.
                </div>
              ) : (
                filteredRecords.map((record) => (
                  <article
                    key={record.id}
                    className={`rounded-[1.5rem] border p-4 transition ${
                      selectedRecord?.id === record.id
                        ? "border-cyan-300/50 bg-cyan-300/8"
                        : "border-white/10 bg-white/5 hover:bg-white/8"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-xs uppercase tracking-[0.2em] text-slate-500">
                          Kayit #{record.id}
                        </div>
                        <div className="mt-2 font-['Space_Grotesk'] text-xl font-semibold text-white">
                          {record.label || "Etiket bekleniyor"}
                        </div>
                      </div>
                      <span className="rounded-full border border-white/10 bg-white/8 px-3 py-1 text-xs font-semibold text-slate-200">
                        {record.label || "No label"}
                      </span>
                    </div>

                    <p className="mt-4 line-clamp-4 text-sm leading-7 text-slate-300">
                      {record.text}
                    </p>

                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleSelectRecord(record)}
                        className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-slate-100 transition hover:bg-white/10"
                      >
                        <IconEdit size={16} />
                        Duzenle
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(record.id)}
                        disabled={saving}
                        className="inline-flex items-center gap-2 rounded-full border border-rose-400/20 bg-rose-400/10 px-4 py-2 text-sm font-semibold text-rose-100 transition hover:bg-rose-400/18 disabled:cursor-not-allowed disabled:opacity-70"
                      >
                        <IconTrash size={16} />
                        Sil
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default TextService;
