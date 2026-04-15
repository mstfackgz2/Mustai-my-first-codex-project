import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";

function AppLayout() {
  return (
    <div className="min-h-screen bg-[var(--page-bg)] text-slate-100">
      <Navbar />
      <div className="min-h-screen pt-20">
        <Outlet />
      </div>
    </div>
  );
}

export default AppLayout;
