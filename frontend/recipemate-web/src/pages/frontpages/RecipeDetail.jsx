import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import apiClient from "../../utils/apiClient";

export default function RecipeDetail() {
  const { id } = useParams();

  const {
    data: recipe,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["recipe", id],
    queryFn: async () => {
      const response = await apiClient.get(`/recipes/${id}`);
      return response.data.data;
    },
  });

  const handleAddFavorite = async () => {
    try {
      await apiClient.post("/favorites", {
        user_id: 1,
        recipe_id: recipe.id,
      });

      alert("Resep berhasil disimpan ke favorit!");
    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Gagal menambahkan resep ke favorit."
      );
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <p className="text-[#796653] text-lg">
          Memuat detail resep...
        </p>
      </div>
    );
  }

  if (error || !recipe) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-6">
        <h2 className="text-2xl font-bold text-[#4B3621] mb-3">
          Resep Tidak Ditemukan
        </h2>
        <p className="text-[#796653] mb-6">
          Maaf, resep yang kamu cari tidak tersedia.
        </p>
        <Link
          to="/"
          className="bg-[#8B5E3C] text-white px-6 py-3 rounded-full hover:bg-[#6F4E37] transition"
        >
          Kembali ke Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-6 md:px-10 py-12">

      {/* Back Button */}
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-[#8B5E3C] hover:text-[#4B3621] font-medium mb-8 transition"
      >
        <span>←</span>
        Kembali ke Dashboard
      </Link>

      {/* Recipe Header */}
      <div className="mb-10">
        <p className="text-sm font-semibold tracking-widest uppercase text-[#A07856] mb-3">
          Recipe Details
        </p>

        <h1 className="text-3xl md:text-5xl font-bold text-[#4B3621] mb-5">
          {recipe.title}
        </h1>

        <p className="text-[#796653] text-base md:text-lg leading-relaxed max-w-3xl">
          {recipe.description || "Belum ada deskripsi untuk resep ini."}
        </p>
      </div>

      {/* Recipe Information */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-12">

        <div className="bg-[#E8D8C3] rounded-2xl p-6">
          <p className="text-sm text-[#796653] mb-2">
            Kategori
          </p>
          <h3 className="text-lg font-bold text-[#4B3621]">
            {recipe.category?.name || "Belum ada kategori"}
          </h3>
        </div>

        <div className="bg-[#E8D8C3] rounded-2xl p-6">
          <p className="text-sm text-[#796653] mb-2">
            Waktu Memasak
          </p>
          <h3 className="text-lg font-bold text-[#4B3621]">
            {recipe.cooking_time
              ? `${recipe.cooking_time} Menit`
              : "Belum ditentukan"}
          </h3>
        </div>

        <div className="bg-[#E8D8C3] rounded-2xl p-6">
          <p className="text-sm text-[#796653] mb-2">
            Jumlah Porsi
          </p>
          <h3 className="text-lg font-bold text-[#4B3621]">
            {recipe.servings
              ? `${recipe.servings} Orang`
              : "Belum ditentukan"}
          </h3>
        </div>

      </div>

      {/* Ingredients and Instructions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

        {/* Ingredients */}
        <section className="bg-white/70 border border-[#E8D8C3] rounded-2xl p-6 md:p-8">
          <div className="mb-6">
            <p className="text-sm text-[#A07856] font-semibold tracking-widest uppercase mb-2">
              Prepare First
            </p>
            <h2 className="text-2xl font-bold text-[#4B3621]">
              Bahan-bahan
            </h2>
          </div>

          <div className="text-[#796653] leading-8 whitespace-pre-line">
            {recipe.ingredients || "Belum ada bahan-bahan yang ditambahkan."}
          </div>
        </section>

        {/* Instructions */}
        <section className="bg-white/70 border border-[#E8D8C3] rounded-2xl p-6 md:p-8">
          <div className="mb-6">
            <p className="text-sm text-[#A07856] font-semibold tracking-widest uppercase mb-2">
              Let's Start Cooking
            </p>
            <h2 className="text-2xl font-bold text-[#4B3621]">
              Cara Membuat
            </h2>
          </div>

          <div className="text-[#796653] leading-8 whitespace-pre-line">
            {recipe.instructions || "Belum ada langkah memasak yang ditambahkan."}
          </div>
        </section>

      </div>

      {/* Favorite Button */}
      <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-5 bg-[#E8D8C3] rounded-2xl p-6 md:p-8">
        <div>
          <h3 className="text-xl font-bold text-[#4B3621] mb-2">
            Suka dengan resep ini?
          </h3>
          <p className="text-sm text-[#796653]">
            Simpan resep ini agar mudah ditemukan kembali.
          </p>
        </div>

        <button
          onClick={handleAddFavorite}
          className="w-full sm:w-auto bg-[#8B5E3C] text-white px-7 py-3 rounded-full font-semibold hover:bg-[#6F4E37] transition duration-200"
        >
          ♡ Simpan ke Favorit
        </button>
      </div>

    </div>
  );
}
