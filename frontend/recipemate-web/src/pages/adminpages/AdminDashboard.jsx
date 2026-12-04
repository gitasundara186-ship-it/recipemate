import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import apiClient from "../../utils/apiClient";
import useDocumentTitle from "../../hooks/useDocumentTitle";

export default function AdminDashboard() {
  useDocumentTitle(
  "Dashboard Pengelola | Admin RecipeMate",
  "Ringkasan statistik resep, kategori, bahan makanan, dan pengguna di RecipeMate."
  );
  const [stats, setStats] = useState({
    recipes: "—",
    categories: "—",
    ingredients: "—",
    users: "—",
  });

  useEffect(() => {
    const extractCount = (result) => {
      if (result.status !== "fulfilled") return 0;
      const payload = result.value.data?.data ?? result.value.data;
      if (typeof payload?.total === "number") return payload.total;
      if (Array.isArray(payload?.data)) return payload.data.length;
      if (Array.isArray(payload)) return payload.length;
      return 0;
    };

    const fetchStats = async () => {
      const [recRes, catRes, ingRes, usrRes] = await Promise.allSettled([
        apiClient.get("/recipes"),
        apiClient.get("/categories"),
        apiClient.get("/ingredients"),
        apiClient.get("/users"),
      ]);

      setStats({
        recipes: extractCount(recRes),
        categories: extractCount(catRes),
        ingredients: extractCount(ingRes),
        users: extractCount(usrRes),
      });
    };

    fetchStats();
  }, []);

  const statCards = [
    { label: "Total Resep", value: stats.recipes, desc: "Resep yang tersedia" },
    { label: "Kategori", value: stats.categories, desc: "Kategori resep" },
    { label: "Bahan", value: stats.ingredients, desc: "Data bahan makanan" },
    { label: "Pengguna", value: stats.users, desc: "Pengguna terdaftar" },
  ];

  const menus = [
    {
      title: "Kelola Resep",
      desc: "Tambah, edit, dan hapus data resep beserta foto masakan.",
      link: "/admin/recipes",
    },
    {
      title: "Kelola Kategori",
      desc: "Atur kategori resep yang tersedia di katalog.",
      link: "/admin/categories",
    },
    {
      title: "Kelola Bahan",
      desc: "Kelola daftar master bahan makanan.",
      link: "/admin/ingredients",
    },
    {
      title: "Data Pengguna",
      desc: "Lihat dan kelola akun pengguna terdaftar.",
      link: "/admin/users",
    },
    {
      title: "Riwayat AI",
      desc: "Pantau aktivitas penggunaan fitur Generate Recipe.",
      link: "/admin/riwayat-ai",
    },
  ];

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header Atas Senada Frontpage */}
      <div className="flex flex-wrap justify-between items-center mb-8 gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#8C6D53] font-semibold">
            ADMIN OVERVIEW
          </p>
          <h1 className="text-3xl font-bold text-[#4A3520] mt-1">
            Dashboard Pengelola
          </h1>
        </div>
        <Link
          to="/admin/recipes/create"
          className="bg-[#6B4E31] hover:bg-[#4A3520] text-white text-sm font-medium px-6 py-3 rounded-full shadow-xs transition"
        >
          + Tambah Resep Baru
        </Link>
      </div>

      {/* 4 Kartu Statistik dengan Aksen Atas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
        {statCards.map((item) => (
          <div
            key={item.label}
            className="bg-white border border-[#E6DDD0] border-t-4 border-t-[#6B4E31] rounded-2xl p-6 shadow-xs"
          >
            <p className="text-sm font-medium text-[#7D6B5D] mb-2">
              {item.label}
            </p>
            <p className="text-3xl font-bold text-[#4A3520] mb-1">
              {item.value}
            </p>
            <p className="text-xs text-[#9C8B7D]">{item.desc}</p>
          </div>
        ))}
      </div>

      {/* Menu Pengelolaan */}
      <div className="mb-5">
        <h2 className="text-xl font-bold text-[#4A3520]">Menu Pengelolaan</h2>
        <p className="text-sm text-[#7D6B5D]">
          Pilih modul di bawah untuk mengelola data aplikasi RecipeMate.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {menus.map((menu) => (
          <Link
            key={menu.title}
            to={menu.link}
            className="group bg-white border border-[#E6DDD0] rounded-2xl p-6 hover:bg-[#FAF6F0] hover:border-[#8C6D53] transition flex flex-col justify-between"
          >
            <div>
              <h3 className="text-base font-bold text-[#4A3520] mb-2">
                {menu.title}
              </h3>
              <p className="text-sm text-[#7D6B5D] mb-6">{menu.desc}</p>
            </div>
            <span className="inline-block w-fit px-4 py-1.5 rounded-full bg-[#F3ECE1] group-hover:bg-[#6B4E31] text-[#4A3520] group-hover:text-white text-xs font-semibold transition">
              Buka Menu →
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}