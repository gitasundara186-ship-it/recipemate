import { NavLink, Outlet, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function AdminLayout() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const navItems = [
    { name: "Dashboard", path: "/admin/dashboard" },
    { name: "Resep", path: "/admin/recipes" },
    { name: "Kategori", path: "/admin/categories" },
    { name: "Bahan", path: "/admin/ingredients" },
    { name: "Pengguna", path: "/admin/users" },
    { name: "Riwayat AI", path: "/admin/riwayat-ai" },
  ];

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen flex bg-[#F7F3EB] text-[#4A3520]">
      {/* Sidebar */}
      <aside className="w-64 sticky top-0 h-screen shrink-0 overflow-y-auto bg-[#4A3520] text-[#FAF6F0] flex flex-col justify-between p-6 shadow-md">
        <div>
          <div className="mb-8 px-3 border-b border-[#5E452C] pb-5">
            <Link
              to="/"
              className="text-2xl font-bold tracking-tight text-white"
            >
              RecipeMate<span className="text-[#C8A27C">.</span>
            </Link>

            <p className="text-xs uppercase tracking-widest text-[#D5C3B0] mt-1">
              Admin Workspace
            </p>
          </div>

          <nav className="space-y-1.5">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `block px-4 py-2.5 rounded-full text-sm transition ${
                    isActive
                      ? "bg-[#7A5836] text-white font-semibold shadow-xs"
                      : "text-[#E5D7C6] hover:bg-[#5B4229] hover:text-white"
                  }`
                }
              >
                {item.name}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="space-y-2 border-t border-[#5E452C] pt-4 mt-6">
          <Link
            to="/"
            className="block px-4 py-2 text-xs text-[#D5C3B0] hover:text-white transition"
          >
            ← Lihat Halaman Depan
          </Link>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#F5B7B1] hover:bg-[#5B4229] rounded-full transition text-left"
          >
            <span>↪</span> Logout
          </button>
        </div>
      </aside>

      {/* Konten Utama */}
      <main className="flex-1 p-8 min-w-0">
        <Outlet />
      </main>
    </div>
  );
}