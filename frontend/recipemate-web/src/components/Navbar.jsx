import { Link, NavLink } from "react-router-dom";

export default function Navbar() {
  const linkClass = ({ isActive }) =>
    `transition duration-200 ${
      isActive
        ? "text-[#8B5E3C] font-bold"
        : "text-[#796653] hover:text-[#8B5E3C]"
    }`;

  return (
    <nav className="bg-[#F5EFE6] px-6 md:px-12 py-6">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-5">

        <Link
          to="/"
          className="text-2xl font-bold text-[#4B3621] tracking-tight"
        >
          RecipeMate<span className="text-[#A07856]">.</span>
        </Link>

        <div className="flex items-center gap-6 md:gap-9 text-sm md:text-base font-medium">
          <NavLink to="/" end className={linkClass}>
            Dashboard
          </NavLink>

          <NavLink to="/favorites" className={linkClass}>
            Favorites
          </NavLink>

          <NavLink to="/generate" className={linkClass}>
            Generate Recipe
          </NavLink>
        </div>

      </div>
    </nav>
  );
}
