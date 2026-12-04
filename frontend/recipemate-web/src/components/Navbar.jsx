import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../contexts/AuthContext";

export default function Navbar() {
  const { isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const linkClass = ({ isActive }) =>
    `transition duration-200 ${
      isActive
        ? "text-[#8B5E3C] font-bold"
        : "text-[#796653] hover:text-[#8B5E3C]"
    }`;

  const handleLogout = async () => {
    setIsProfileOpen(false);
    await logout();
    toast.success("Berhasil logout.");
    navigate("/");
  };

  const handleRecipesClick = () => {
    if (window.location.pathname !== "/") {
      navigate("/#recipes");
      setTimeout(() => {
        document.getElementById("recipes")?.scrollIntoView({
          behavior: "smooth",
        });
      }, 100);
    } else {
      document.getElementById("recipes")?.scrollIntoView({
        behavior: "smooth",
      });
    }
  };

  return (
    <nav className="bg-[#F5EFE6] px-6 md:px-12 py-4">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-5">
        <Link
          to="/"
          className="text-2xl font-bold text-[#4B3621] tracking-tight"
        >
          RecipeMate<span className="text-[#A07856]">.</span>
        </Link>

        <div className="flex flex-wrap items-center justify-center gap-5 md:gap-8 text-sm md:text-base font-medium">
          <NavLink to="/" end className={linkClass}>
            Dashboard
          </NavLink>

          <button
            type="button"
            onClick={handleRecipesClick}
            className="text-[#796653] hover:text-[#8B5E3C] transition"
          >
            Recipes
          </button>

          <NavLink to="/favorites" className={linkClass}>
            Favorites
          </NavLink>

          {!isAuthenticated ? (
            <>
              <Link
                to="/login"
                className="text-[#796653] hover:text-[#8B5E3C]"
              >
                Login
              </Link>

              <Link
                to="/register"
                className="bg-[#8B5E3C] text-white px-5 py-2 rounded-full hover:bg-[#6F4E37] transition"
              >
                Register
              </Link>
            </>
          ) : (
            <>
              {isAdmin && (
                <Link
                  to="/admin/dashboard"
                  className="text-[#8B5E3C] font-semibold hover:text-[#6F4E37]"
                >
                  Admin Panel
                </Link>
              )}

              {/* Avatar profil dan dropdown Logout */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsProfileOpen((prev) => !prev)}
                  aria-label="Buka menu profil"
                  aria-expanded={isProfileOpen}
                  className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#8B6548] bg-[#E5E5E5] text-[#777777] transition hover:bg-[#D8D8D8]"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-8 w-8"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 21c0-4.2 3.6-7 8-7s8 2.8 8 7H4z" />
                  </svg>
                </button>

                {isProfileOpen && (
                  <div className="absolute right-0 top-full z-50 mt-2 w-36 overflow-hidden rounded-xl border border-[#E5D5C5] bg-[#FFF9F1] py-2 shadow-lg">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full px-4 py-2 text-left text-sm text-[#5A3E2B] transition hover:bg-[#F3E5D5]"
                    >
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}