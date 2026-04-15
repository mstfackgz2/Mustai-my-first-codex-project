import { Link, NavLink } from "react-router-dom";

const navigationItems = [
  { to: "/", label: "Kontrol Merkezi" },
  { to: "/text-service", label: "Metin Servisi" },
  { to: "/plate-service", label: "Plaka Servisi" },
];

function Navbar() {
  return (
    <header className="fixed top-0 left-0 z-50 w-full border-b border-white/10 bg-slate-950/70 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-4 md:px-8">
        <Link
          to="/"
          className="flex items-center gap-3 rounded-full border border-white/10 bg-white/5 px-4 py-2 transition hover:bg-white/10"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#22d3ee,#f59e0b)] shadow-[0_10px_40px_rgba(34,211,238,0.16)]">
            <span className="font-['Space_Grotesk'] text-lg font-bold text-slate-950">M</span>
          </div>
          <div>
            <div className="font-['Space_Grotesk'] text-sm uppercase tracking-[0.28em] text-cyan-200">
              MustAI
            </div>
          </div>
        </Link>

        <nav className="hidden items-center gap-2 md:flex">
          {navigationItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `rounded-full px-4 py-2 text-sm font-medium transition ${
                  isActive
                    ? "bg-white text-slate-950"
                    : "text-slate-300 hover:bg-white/8 hover:text-white"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden rounded-full border border-emerald-400/30 bg-emerald-400/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.24em] text-emerald-200 lg:block">
          OCR + CRUD aktif
        </div>
      </div>
    </header>
  );
}

export default Navbar;
