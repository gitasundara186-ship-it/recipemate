import { useState } from "react";
import apiClient from "../../utils/apiClient";

export default function GenerateRecipe() {
  const [ingredients, setIngredients] = useState("");
  const [recipe, setRecipe] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleGenerate = async () => {
    if (!ingredients.trim()) {
      setError("Masukkan bahan makanan terlebih dahulu.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setRecipe(null);

      const response = await apiClient.post("/generate-recipe", {
        ingredients: ingredients,
      });

      setRecipe(response.data.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Gagal membuat resep. Silakan coba lagi."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-6 md:px-10 py-12">
      <div className="text-center mb-10">
        <p className="text-sm font-semibold tracking-widest uppercase text-[#A07856] mb-3">
          AI Recipe Generator
        </p>

        <h1 className="text-3xl md:text-4xl font-bold text-[#4B3621] mb-4">
          Create Your Own Recipe
        </h1>

        <p className="text-[#796653] max-w-2xl mx-auto leading-relaxed">
          Masukkan bahan makanan yang tersedia di dapurmu.
          AI akan membantu membuatkan resep yang bisa kamu coba.
        </p>
      </div>

      <div className="bg-white/70 border border-[#E8D8C3] rounded-2xl p-6 md:p-8 shadow-sm">
        <label className="block font-semibold text-[#4B3621] mb-3">
          Bahan Makanan yang Tersedia
        </label>

        <textarea
          value={ingredients}
          onChange={(e) => setIngredients(e.target.value)}
          placeholder="Contoh: telur, nasi, ayam, bawang putih, kecap manis..."
          className="w-full border border-[#D8C3AA] rounded-xl p-4 text-[#4B3621] bg-[#FAF7F2] focus:outline-none focus:ring-2 focus:ring-[#A07856] resize-none"
          rows="4"
        />

        <p className="text-sm text-[#A07856] mt-2 mb-5">
          Pisahkan setiap bahan menggunakan tanda koma.
        </p>

        <button
          onClick={handleGenerate}
          disabled={loading}
          className="w-full sm:w-auto bg-[#8B5E3C] text-white px-8 py-3 rounded-full font-semibold hover:bg-[#6F4E37] transition duration-200 disabled:opacity-50"
        >
          {loading ? "Sedang Membuat Resep..." : "✨ Generate Resep"}
        </button>

        {error && (
          <p className="text-red-600 mt-4 text-sm">
            {error}
          </p>
        )}
      </div>

      {loading && (
        <div className="text-center py-12">
          <p className="text-[#8B5E3C] font-medium">
            AI sedang meracik resep untukmu...
          </p>
          <p className="text-sm text-[#796653] mt-2">
            Mohon tunggu sebentar.
          </p>
        </div>
      )}

      {recipe && (
        <div className="mt-10">
          <div className="bg-[#E8D8C3] rounded-2xl p-6 md:p-8 mb-8">
            <p className="text-sm font-semibold tracking-widest uppercase text-[#8B5E3C] mb-3">
              Your AI Generated Recipe
            </p>

            <h2 className="text-2xl md:text-3xl font-bold text-[#4B3621] mb-4">
              {recipe.title}
            </h2>

            <p className="text-[#796653] leading-relaxed">
              {recipe.description}
            </p>

            <div className="flex flex-wrap gap-4 mt-6">
              <div className="bg-white/70 rounded-xl px-5 py-3">
                <p className="text-xs text-[#796653]">Waktu Memasak</p>
                <p className="font-bold text-[#4B3621]">
                  {recipe.cooking_time} Menit
                </p>
              </div>

              <div className="bg-white/70 rounded-xl px-5 py-3">
                <p className="text-xs text-[#796653]">Jumlah Porsi</p>
                <p className="font-bold text-[#4B3621]">
                  {recipe.servings} Orang
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="bg-white/70 border border-[#E8D8C3] rounded-2xl p-6 md:p-8">
              <p className="text-sm font-semibold tracking-widest uppercase text-[#A07856] mb-2">
                Prepare First
              </p>

              <h3 className="text-xl font-bold text-[#4B3621] mb-5">
                Bahan-bahan
              </h3>

              <ul className="space-y-3">
                {recipe.ingredients.map((item, index) => (
                  <li
                    key={index}
                    className="flex gap-3 text-[#796653] leading-relaxed"
                  >
                    <span className="text-[#8B5E3C]">•</span>
                    {item}
                  </li>
                ))}
              </ul>
            </section>

            <section className="bg-white/70 border border-[#E8D8C3] rounded-2xl p-6 md:p-8">
              <p className="text-sm font-semibold tracking-widest uppercase text-[#A07856] mb-2">
                Let's Start Cooking
              </p>

              <h3 className="text-xl font-bold text-[#4B3621] mb-5">
                Cara Membuat
              </h3>

              <ol className="space-y-4">
                {recipe.instructions.map((step, index) => (
                  <li key={index} className="flex gap-3">
                    <span className="flex-shrink-0 w-7 h-7 rounded-full bg-[#E8D8C3] text-[#8B5E3C] flex items-center justify-center text-sm font-bold">
                      {index + 1}
                    </span>

                    <p className="text-[#796653] leading-relaxed">
                      {step}
                    </p>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          <div className="text-center mt-8">
            <button
              onClick={() => {
                setRecipe(null);
                setIngredients("");
                setError("");
              }}
              className="border border-[#8B5E3C] text-[#8B5E3C] px-7 py-3 rounded-full font-semibold hover:bg-[#E8D8C3] transition"
            >
              Buat Resep Baru
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
