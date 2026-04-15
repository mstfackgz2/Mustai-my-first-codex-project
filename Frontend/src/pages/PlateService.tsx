import { useCallback, useEffect, useState, type ChangeEvent } from "react";
import { notifications } from "@mantine/notifications";
import {
  IconCheck,
  IconDatabaseEdit,
  IconEdit,
  IconMapPin,
  IconPhotoScan,
  IconScan,
  IconSearch,
  IconTrash,
  IconUpload,
} from "@tabler/icons-react";
import { plateApi } from "../services/plateApi";
import type { PlatePayload, PlateRecord, PlateStatus } from "../types/plate";

const statusTone: Record<PlateStatus, string> = {
  Onaylandi: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
  Incelemede: "border-amber-300/30 bg-amber-300/10 text-amber-100",
  "Kara Liste": "border-rose-400/30 bg-rose-400/10 text-rose-100",
};

const defaultBoundingBox = { x: 0.18, y: 0.5, width: 0.48, height: 0.16 };

function toPercent(value: number) {
  return Math.round(value * 100);
}

function PlateService() {
  const [records, setRecords] = useState<PlateRecord[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [plateValue, setPlateValue] = useState("");
  const [ownerValue, setOwnerValue] = useState("");
  const [locationValue, setLocationValue] = useState("Ana Giris Kamerasi");
  const [noteValue, setNoteValue] = useState("");
  const [statusValue, setStatusValue] = useState<PlateStatus>("Incelemede");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string | null>(null);
  const [imageData, setImageData] = useState<string | null>(null);
  const [ocrPlate, setOcrPlate] = useState("");
  const [confidence, setConfidence] = useState(0);
  const [boundingBox, setBoundingBox] = useState(defaultBoundingBox);
  const [detectorSource, setDetectorSource] = useState("hazir degil");

  const selectedRecord = records.find((record) => record.id === selectedId) ?? null;
  const filteredRecords = records.filter((record) => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      return true;
    }

    return (
      record.plate.toLowerCase().includes(normalized) ||
      record.owner.toLowerCase().includes(normalized) ||
      record.location.toLowerCase().includes(normalized) ||
      record.status.toLowerCase().includes(normalized)
    );
  });

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await plateApi.list();
      setRecords(result);

      if (result.length > 0) {
        loadRecordIntoForm(result[0]);
      } else {
        resetForm();
      }
    } catch (caughtError) {
      const message =
        caughtError instanceof Error ? caughtError.message : "Plaka kayitlari yuklenemedi.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  useEffect(() => {
    return () => {
      if (imagePreview && imagePreview.startsWith("blob:")) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const loadRecordIntoForm = (record: PlateRecord) => {
    setSelectedId(record.id);
    setPlateValue(record.plate);
    setOwnerValue(record.owner);
    setLocationValue(record.location);
    setNoteValue(record.note);
    setStatusValue(record.status);
    setOcrPlate(record.plate);
    setConfidence(toPercent(record.confidence));
    setImageName(record.image_name);
    setImageData(record.image_data);
    setImagePreview(record.image_data);
    setBoundingBox(defaultBoundingBox);
    setDetectorSource("kayit");
  };

  const resetForm = () => {
    setSelectedId(null);
    setPlateValue("");
    setOwnerValue("");
    setLocationValue("Ana Giris Kamerasi");
    setNoteValue("");
    setStatusValue("Incelemede");
    setOcrPlate("");
    setConfidence(0);
    setImageName(null);
    setImageData(null);
    setImagePreview(null);
    setBoundingBox(defaultBoundingBox);
    setDetectorSource("hazir degil");
  };

  const handleImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (imagePreview && imagePreview.startsWith("blob:")) {
      URL.revokeObjectURL(imagePreview);
    }

    const nextPreview = URL.createObjectURL(file);
    setImagePreview(nextPreview);
    setImageName(file.name);

    const fileData = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Dosya okunamadi."));
      reader.readAsDataURL(file);
    });

    setImageData(fileData);
    setDetectorSource("hazir");
    setSelectedId(null);
    setOcrPlate("");
    setPlateValue("");
    setConfidence(0);
    setBoundingBox(defaultBoundingBox);

    notifications.show({
      color: "teal",
      title: "Fotograf alindi",
      message: `${file.name} yuklendi. Simdi OCR calistirabilirsin.`,
    });
  };

  const handleSimulateDetection = async () => {
    if (!imageData) {
      notifications.show({
        color: "yellow",
        title: "Fotograf gerekli",
        message: "Plaka okumadan once bir fotograf yuklemelisin.",
      });
      return;
    }

    setDetecting(true);
    setError(null);

    try {
      const detection = await plateApi.detect(imageData, imageName);
      setOcrPlate(detection.plate);
      setPlateValue(detection.plate);
      setConfidence(toPercent(detection.confidence));
      setBoundingBox(detection.bounding_box);
      setDetectorSource(detection.detector_source);

      if (!detection.plate) {
        notifications.show({
          color: "yellow",
          title: "Plaka okunamadi",
          message: `EasyOCR fotografi taradi ama gecerli plaka metni cikaramadi. Box kaynagi: ${detection.detector_source}.`,
        });
        return;
      }

      notifications.show({
        color: "blue",
        title: "Plaka okundu",
        message: `${detection.plate} sonucu alindi. Box kaynagi: ${detection.detector_source}.`,
      });
    } catch (caughtError) {
      const message =
        caughtError instanceof Error ? caughtError.message : "Plaka algilama tamamlanamadi.";
      setError(message);
    } finally {
      setDetecting(false);
    }
  };

  const handleSubmit = async () => {
    const normalizedPlate = plateValue.trim().toUpperCase();
    if (!normalizedPlate || !ownerValue.trim() || !locationValue.trim()) {
      notifications.show({
        color: "yellow",
        title: "Eksik alan",
        message: "Plaka, sahip ve lokasyon alanlari zorunludur.",
      });
      return;
    }

    const payload: PlatePayload = {
      plate: normalizedPlate,
      owner: ownerValue.trim(),
      location: locationValue.trim(),
      status: statusValue,
      note: noteValue.trim(),
      image_name: imageName,
      image_data: imageData,
      confidence: confidence / 100,
    };

    setSaving(true);
    setError(null);

    try {
      const result = selectedId
        ? await plateApi.update(selectedId, payload)
        : await plateApi.create(payload);

      await loadRecords();
      loadRecordIntoForm(result);

      notifications.show({
        color: "teal",
        title: selectedId ? "Kayit guncellendi" : "Yeni kayit olusturuldu",
        message: `${result.plate} kaydi backend uzerinden kaydedildi.`,
      });
    } catch (caughtError) {
      const message =
        caughtError instanceof Error ? caughtError.message : "Kayit islemi basarisiz oldu.";
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    setSaving(true);
    setError(null);

    try {
      const deletedRecord = await plateApi.remove(id);
      await loadRecords();

      if (selectedId === id) {
        resetForm();
      }

      notifications.show({
        color: "red",
        title: "Kayit silindi",
        message: `${deletedRecord.plate} listeden kaldirildi.`,
      });
    } catch (caughtError) {
      const message =
        caughtError instanceof Error ? caughtError.message : "Kayit silinemedi.";
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="relative overflow-hidden px-4 pb-12 pt-8 md:px-8 md:pb-20 md:pt-10">
      <div className="absolute left-0 top-32 h-72 w-72 rounded-full bg-cyan-400/12 blur-3xl" />
      <div className="absolute right-[-4rem] top-10 h-96 w-96 rounded-full bg-amber-400/12 blur-3xl" />

      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-[2rem] border border-white/10 bg-[linear-gradient(135deg,rgba(15,23,42,0.94),rgba(30,41,59,0.82))] p-8 shadow-[0_30px_120px_rgba(2,6,23,0.45)]">
            <div className="inline-flex rounded-full border border-cyan-300/20 bg-cyan-300/8 px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-cyan-100">
              Plate Vision Desk
            </div>

            <h1 className="mt-5 max-w-3xl font-['Space_Grotesk'] text-4xl font-semibold text-white md:text-5xl">
              Fotograf yukle, resmi tara, plakayi oku ve kaydi yonet.
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-300 md:text-base">
              Bu akis gercek zamanli degil. Operator sisteme tek bir fotograf yukler,
              backend bu fotografi tarar, plaka sonucunu ve isaretlenen kutuyu dondurur,
              sonra sonuc CRUD formuna aktarilir.
            </p>

            <div className="mt-8 grid gap-4 md:grid-cols-3">
              <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
                <div className="text-xs uppercase tracking-[0.24em] text-slate-400">
                  Box Kaynagi
                </div>
                <div className="mt-3 font-['Space_Grotesk'] text-3xl font-semibold text-white">
                  {detectorSource}
                </div>
                <div className="mt-1 text-sm text-slate-400">yolo veya fallback</div>
              </div>
              <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
                <div className="text-xs uppercase tracking-[0.24em] text-slate-400">
                  Kayit Sayisi
                </div>
                <div className="mt-3 font-['Space_Grotesk'] text-3xl font-semibold text-white">
                  {records.length}
                </div>
                <div className="mt-1 text-sm text-slate-400">Backend CRUD listesi</div>
              </div>
              <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
                <div className="text-xs uppercase tracking-[0.24em] text-slate-400">
                  Son Okunan
                </div>
                <div className="mt-3 font-['Space_Grotesk'] text-3xl font-semibold text-white">
                  {ocrPlate}
                </div>
                <div className="mt-1 text-sm text-slate-400">Yuklenen fotograf sonucu</div>
              </div>
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/10 bg-white/6 p-6 shadow-[0_25px_100px_rgba(2,6,23,0.35)] backdrop-blur-xl">
            <div className="flex items-center gap-3 text-slate-100">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-300/12 text-amber-200">
                <IconPhotoScan size={24} />
              </div>
              <div>
                <h2 className="font-['Space_Grotesk'] text-2xl font-semibold">Akis Ozet</h2>
                <p className="text-sm text-slate-400">Fotograf yukleme akisina gore</p>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              {[
                "1. Operator tek bir arac fotografi yukler.",
                "2. Frontend resmi backend detect endpoint'ine gonderir.",
                "3. Operator sonucu duzeltir ve CRUD formunu kaydeder.",
                "4. Kayit listesi tekrar cekilir ve tablo aninda guncellenir.",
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
          </div>
        ) : null}

        <div className="grid gap-6 2xl:grid-cols-[1.1fr_0.9fr_1fr]">
          <div className="rounded-[2rem] border border-white/10 bg-slate-950/60 p-6 shadow-[0_20px_70px_rgba(2,6,23,0.35)]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-['Space_Grotesk'] text-2xl font-semibold text-white">
                  Fotograf Yukleme ve Isaretleme
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Yuklenen tek fotograf taranir, sonuc kutu ile isaretlenir.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-slate-100 transition hover:bg-white/10">
                <IconUpload size={18} />
                Fotograf ekle
                <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
              </label>
            </div>

            <div className="mt-6 overflow-hidden rounded-[1.75rem] border border-white/10 bg-[radial-gradient(circle_at_top,rgba(56,189,248,0.12),rgba(15,23,42,0.8))] p-4">
              <div className="relative aspect-[16/11] overflow-hidden rounded-[1.4rem] border border-white/10 bg-slate-900">
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt="Plaka tarama onizlemesi"
                    className="h-full w-full object-cover opacity-90"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-[linear-gradient(135deg,rgba(8,47,73,0.95),rgba(15,23,42,0.92))] px-6 text-center">
                    <div className="font-['Space_Grotesk'] text-3xl font-semibold text-white">
                      Fotograf yuklenmedi
                    </div>
                    <div className="mt-3 max-w-md text-sm leading-7 text-slate-400">
                      Arac fotografi ekledikten sonra backend resmi tarar, plaka alanini
                      isaretler ve sonucu forma aktarir.
                    </div>
                  </div>
                )}
                <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,23,42,0.05),rgba(15,23,42,0.55))]" />

                {imagePreview ? (
                  <div
                    className="absolute border-2 border-amber-300 shadow-[0_0_0_1px_rgba(253,224,71,0.25),0_0_40px_rgba(253,224,71,0.18)]"
                    style={{
                      left: `${boundingBox.x * 100}%`,
                      top: `${boundingBox.y * 100}%`,
                      width: `${boundingBox.width * 100}%`,
                      height: `${boundingBox.height * 100}%`,
                    }}
                  >
                    <div className="absolute left-0 top-0 translate-y-[-110%] rounded-lg bg-amber-300 px-3 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-950 shadow-lg">
                      OCR Plate Box · %{confidence}
                    </div>
                    <div className="absolute bottom-0 left-0 translate-y-[115%] rounded-lg bg-slate-950/85 px-4 py-2 font-['Space_Grotesk'] text-sm tracking-[0.25em] text-white">
                      {ocrPlate}
                    </div>
                  </div>
                ) : null}

                <div className="absolute bottom-4 left-4 rounded-full border border-white/10 bg-slate-950/70 px-4 py-2 text-xs uppercase tracking-[0.22em] text-slate-200">
                  {imageName ?? "fotograf-yuklenmedi"}
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void handleSimulateDetection()}
                disabled={detecting}
                className="inline-flex items-center gap-2 rounded-full bg-cyan-300 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-70"
              >
                <IconScan size={18} />
                {detecting ? "Fotograf taraniyor..." : "Fotografi tara ve plakayi oku"}
              </button>
              <button
                type="button"
                onClick={() => setPlateValue(ocrPlate)}
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-100 transition hover:bg-white/10"
              >
                <IconCheck size={18} />
                Sonucu forma aktar
              </button>
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/10 bg-white/6 p-6 shadow-[0_20px_70px_rgba(2,6,23,0.35)] backdrop-blur-xl">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-300/12 text-cyan-100">
                <IconDatabaseEdit size={24} />
              </div>
              <div>
                <h2 className="font-['Space_Grotesk'] text-2xl font-semibold text-white">
                  Kayit Formu
                </h2>
                <p className="text-sm text-slate-400">
                  CRUD backend'i ile calisan operator formu.
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-4">
              <label className="grid gap-2">
                <span className="text-sm font-medium text-slate-300">Okunan plaka</span>
                <input
                  value={plateValue}
                  onChange={(event) => setPlateValue(event.target.value.toUpperCase())}
                  className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300/60"
                  placeholder="34 ABC 482"
                />
              </label>

              <label className="grid gap-2">
                <span className="text-sm font-medium text-slate-300">Arac / sahip</span>
                <input
                  value={ownerValue}
                  onChange={(event) => setOwnerValue(event.target.value)}
                  className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300/60"
                  placeholder="Sirket, ziyaretci veya birim adi"
                />
              </label>

              <label className="grid gap-2">
                <span className="text-sm font-medium text-slate-300">Lokasyon</span>
                <input
                  value={locationValue}
                  onChange={(event) => setLocationValue(event.target.value)}
                  className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300/60"
                  placeholder="Ana Giris Kamerasi"
                />
              </label>

              <label className="grid gap-2">
                <span className="text-sm font-medium text-slate-300">Durum</span>
                <select
                  value={statusValue}
                  onChange={(event) => setStatusValue(event.target.value as PlateStatus)}
                  className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300/60"
                >
                  <option>Onaylandi</option>
                  <option>Incelemede</option>
                  <option>Kara Liste</option>
                </select>
              </label>

              <label className="grid gap-2">
                <span className="text-sm font-medium text-slate-300">Operator notu</span>
                <textarea
                  value={noteValue}
                  onChange={(event) => setNoteValue(event.target.value)}
                  className="min-h-32 rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300/60"
                  placeholder="Okuma kalitesi, bariyer durumu veya guvenlik notu"
                />
              </label>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-slate-950/55 p-4">
                  <div className="text-xs uppercase tracking-[0.22em] text-slate-500">OCR</div>
                  <div className="mt-2 font-['Space_Grotesk'] text-2xl font-semibold text-white">
                    {ocrPlate}
                  </div>
                </div>
              <div className="rounded-2xl border border-white/10 bg-slate-950/55 p-4">
                <div className="text-xs uppercase tracking-[0.22em] text-slate-500">Tarama Guveni</div>
                <div className="mt-2 font-['Space_Grotesk'] text-2xl font-semibold text-white">
                  %{confidence}
                </div>
                <div className="mt-2 text-xs uppercase tracking-[0.18em] text-slate-500">
                  kaynak: {detectorSource}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={saving}
                className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {saving ? "Kaydediliyor..." : selectedId ? "Kaydi guncelle" : "Yeni kayit olustur"}
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="rounded-full border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-100 transition hover:bg-white/10"
              >
                Formu temizle
              </button>
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/10 bg-slate-950/60 p-6 shadow-[0_20px_70px_rgba(2,6,23,0.35)]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-['Space_Grotesk'] text-2xl font-semibold text-white">
                  CRUD Kayitlari
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Kayitlari ara, sec, duzenle veya sil.
                </p>
              </div>
              <div className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs uppercase tracking-[0.24em] text-slate-300">
                {loading ? "..." : `${filteredRecords.length} satir`}
              </div>
            </div>

            <div className="mt-5 flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <IconSearch size={18} className="text-slate-500" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Plaka, sahip, lokasyon veya durum ara"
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
                        <div className="font-['Space_Grotesk'] text-2xl font-semibold text-white">
                          {record.plate}
                        </div>
                        <div className="mt-1 text-sm text-slate-400">{record.owner}</div>
                      </div>
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusTone[record.status]}`}
                      >
                        {record.status}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-3 text-xs uppercase tracking-[0.2em] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <IconMapPin size={14} />
                        {record.location}
                      </span>
                      <span>%{toPercent(record.confidence)}</span>
                      <span>{record.timestamp}</span>
                    </div>

                    <p className="mt-4 text-sm leading-7 text-slate-300">{record.note}</p>

                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        onClick={() => loadRecordIntoForm(record)}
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

export default PlateService;
