import { Link } from "react-router-dom";
import {
  IconArrowRight,
  IconDatabase,
  IconFocus2,
  IconScanEye,
  IconShieldCheck,
} from "@tabler/icons-react";

const highlightCards = [
  {
    title: "Goruntu yukleme ve OCR",
    description:
      "Kameradan veya galeriden gelen arac fotograflarini tek ekranda alip plaka alanini tespit eden akis.",
    icon: IconScanEye,
  },
  {
    title: "Plakayi isaretleme",
    description:
      "Otomatik tespit sonrasinda kutuyu operatorun kolayca kontrol edebilecegi bir dogrulama paneli.",
    icon: IconFocus2,
  },
  {
    title: "CRUD veri yonetimi",
    description:
      "Okunan plakalari, durumunu, lokasyonunu ve operator notlarini kaydetmek icin sade veri arayuzu.",
    icon: IconDatabase,
  },
];

function Home() {
  return (
    <section className="relative overflow-hidden px-4 pb-12 pt-8 md:px-8 md:pb-20 md:pt-12">
      <div className="absolute left-[-10rem] top-12 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl" />
      <div className="absolute right-[-8rem] top-36 h-96 w-96 rounded-full bg-cyan-400/15 blur-3xl" />

      <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="rounded-[2rem] border border-white/10 bg-white/6 p-8 shadow-[0_30px_120px_rgba(15,23,42,0.45)] backdrop-blur-xl md:p-12">
          <div className="inline-flex rounded-full border border-amber-300/30 bg-amber-300/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-amber-200">
            MustAI Operasyon Paneli
          </div>

          <h1 className="mt-6 max-w-3xl font-['Space_Grotesk'] text-4xl font-semibold tracking-tight text-white md:text-6xl">
            Fotograf yukle, plakayi okut, sonucu isaretle ve kaydi yonet.
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-8 text-slate-300 md:text-lg">
            Bu arayuz; saha kamerasi, otopark girisi veya mobil kontrol senaryolari icin
            tek akista OCR sonucu, operator dogrulamasi ve basit veritabani islemlerini
            birlestirir.
          </p>

          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              to="/plate-service"
              className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-950 transition hover:translate-y-[-1px] hover:bg-amber-100"
            >
              Plaka ekranini ac
              <IconArrowRight size={18} />
            </Link>
            <Link
              to="/text-service"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-slate-100 transition hover:bg-white/10"
            >
              Diger servisi gor
            </Link>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            <div className="rounded-3xl border border-white/10 bg-slate-950/45 p-5">
              <div className="text-xs uppercase tracking-[0.24em] text-slate-400">Tahmini</div>
              <div className="mt-3 font-['Space_Grotesk'] text-3xl font-semibold text-white">
                98.2%
              </div>
              <div className="mt-1 text-sm text-slate-400">OCR guven skoru vitrini</div>
            </div>
            <div className="rounded-3xl border border-white/10 bg-slate-950/45 p-5">
              <div className="text-xs uppercase tracking-[0.24em] text-slate-400">Operasyon</div>
              <div className="mt-3 font-['Space_Grotesk'] text-3xl font-semibold text-white">
                24/7
              </div>
              <div className="mt-1 text-sm text-slate-400">Giris cikis ve saha taramasi</div>
            </div>
            <div className="rounded-3xl border border-white/10 bg-slate-950/45 p-5">
              <div className="text-xs uppercase tracking-[0.24em] text-slate-400">Kayit</div>
              <div className="mt-3 font-['Space_Grotesk'] text-3xl font-semibold text-white">
                CRUD
              </div>
              <div className="mt-1 text-sm text-slate-400">Olustur, guncelle, sil, filtrele</div>
            </div>
          </div>
        </div>

        <div className="grid gap-4">
          {highlightCards.map(({ title, description, icon: Icon }) => (
            <article
              key={title}
              className="rounded-[1.75rem] border border-white/10 bg-[linear-gradient(180deg,rgba(15,23,42,0.88),rgba(15,23,42,0.55))] p-6 shadow-[0_20px_80px_rgba(2,6,23,0.4)]"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/8 text-amber-300">
                <Icon size={28} />
              </div>
              <h2 className="mt-5 font-['Space_Grotesk'] text-2xl font-semibold text-white">
                {title}
              </h2>
              <p className="mt-3 text-sm leading-7 text-slate-300">{description}</p>
            </article>
          ))}

          <div className="rounded-[1.75rem] border border-emerald-300/20 bg-emerald-400/8 p-6">
            <div className="flex items-center gap-3 text-emerald-200">
              <IconShieldCheck size={24} />
              <span className="text-sm font-semibold uppercase tracking-[0.24em]">
                Operator Onayi
              </span>
            </div>
            <p className="mt-4 text-sm leading-7 text-emerald-50/85">
              Otomatik OCR sonucunun yanina manuel duzeltme kutusu eklenerek hatali
              okumalarin sahada aninda duzeltilmesi hedeflenir.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Home;
