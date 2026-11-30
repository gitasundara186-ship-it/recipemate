import { Link, NavLink, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../contexts/AuthContext";

export default function Navbar() {
  const { isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const linkClass = ({ isActive }) =>
    `transition duration-200 ${
      isActive
        ? "text-[#8B5E3C] font-bold"
        : "text-[#796653] hover:text-[#8B5E3C]"
    }`;

  const handleLogout = async () => {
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

              <button
                onClick={handleLogout}
                className="border border-[#8B5E3C] text-[#8B5E3C] px-4 py-2 rounded-full hover:bg-[#8B5E3C] hover:text-white transition"
              >
                Logout
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
