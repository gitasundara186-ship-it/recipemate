import { Link, useOutletContext } from "react-router-dom";
import { useRecipes } from "../../utils/RecipeContext";

export default function Dashboard() {
  const {
    searchTerm,
    setSearchTerm,
    selectedCategory,
    setSelectedCategory,
  } = useOutletContext();

  const { recipes, isLoading, error } = useRecipes();

  if (isLoading) {
    return (
      <p className="p-8 text-[#6F4E37]">
        Memuat resep...
      </p>
    );
  }

  if (error) {
    return (
      <p className="p-8 text-red-700">
        Gagal mengambil data resep. Pastikan server Laravel berjalan.
      </p>
    );
  }

  const recipeList = recipes?.data?.data || [];

  const filteredRecipes = recipeList.filter((recipe) => {
    const matchesSearch = recipe.title
      .toLowerCase()
      .includes(searchTerm.toLowerCase());

    const matchesCategory =
      selectedCategory === "" ||
      recipe.category?.name === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const categories = [
    { name: "Breakfast", icon: "🍳" },
    { name: "Lunch", icon: "🍛" },
    { name: "Dinner", icon: "🍲" },
    { name: "Dessert", icon: "🍰" },
  ];

  return (
    <div className="max-w-6xl mx-auto px-6 md:px-10">

      {/* HERO SECTION */}
      <section className="grid md:grid-cols-2 items-center gap-8 py-12 md:py-20">
        <div>
          <p className="text-[#A07856] font-semibold tracking-[0.25em] text-sm mb-5">
            COOK SOMETHING DELICIOUS
          </p>

          <h1 className="text-4xl md:text-6xl font-bold text-[#4B3621] leading-tight">
            Good Food,
            <br />
            Good Mood.
          </h1>

          <p className="text-[#796653] leading-relaxed mt-6 max-w-md">
            Temukan inspirasi masakan setiap hari.
            Dari hidangan sederhana hingga makanan favorit
            yang bisa kamu buat sendiri di rumah.
          </p>

          <Link
            to="/generate"
            className="inline-block bg-[#6F4E37] text-white px-7 py-3 rounded-full mt-7 hover:bg-[#4B3621] transition"
          >
            Explore Recipes
          </Link>
        </div>

        <div className="h-[280px] md:h-[400px] overflow-hidden rounded-3xl">
          <img
            src="https://images.unsplash.com/photo-1547592180-85f173990554?w=1000"
            alt="Hidangan makanan"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* WHY CHOOSE RECIPemate */}
      <section className="py-14">
        <div className="text-center mb-10">
          <p className="text-[#A07856] font-semibold tracking-widest text-sm">
            WHY RECIPEMATE
          </p>

          <h2 className="text-3xl font-bold text-[#4B3621] mt-2">
            Why Choose Us?
          </h2>

          <p className="text-[#796653] mt-3">
            Temukan pengalaman memasak yang lebih mudah dan menyenangkan.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">

          <div className="bg-white border border-[#E8D8C3] rounded-xl overflow-hidden text-center shadow-sm hover:shadow-md transition">
            <img
              src="https://images.unsplash.com/photo-1547592180-85f173990554?w=600"
              alt="Inspirasi makanan"
              className="w-full h-48 object-cover"
            />

            <div className="p-5">
              <h3 className="text-xl font-bold text-[#4B3621]">
                Delicious Recipes
              </h3>

              <p className="text-[#796653] text-sm mt-3">
                Beragam inspirasi resep makanan untuk menemani setiap harimu.
              </p>
            </div>
          </div>

          <div className="bg-white border border-[#E8D8C3] rounded-xl overflow-hidden text-center shadow-sm hover:shadow-md transition">
            <img
              src="https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=600"
              alt="Memasak di dapur"
              className="w-full h-48 object-cover"
            />

            <div className="p-5">
              <h3 className="text-xl font-bold text-[#4B3621]">
                Easy Cooking
              </h3>

              <p className="text-[#796653] text-sm mt-3">
                Panduan bahan dan langkah memasak yang mudah diikuti.
              </p>
            </div>
          </div>

          <div className="bg-white border border-[#E8D8C3] rounded-xl overflow-hidden text-center shadow-sm hover:shadow-md transition">
            <img
              src="https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=600"
              alt="Hidangan sehat"
              className="w-full h-48 object-cover"
            />

            <div className="p-5">
              <h3 className="text-xl font-bold text-[#4B3621]">
                Find Your Favorite
              </h3>

              <p className="text-[#796653] text-sm mt-3">
                Simpan resep favorit agar mudah ditemukan kembali.
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* EXPLORE BY CATEGORY */}
      <section className="py-14">
        <div className="text-center mb-10">
          <p className="text-[#A07856] font-semibold tracking-widest text-sm">
            FIND YOUR FAVORITE
          </p>

          <h2 className="text-3xl font-bold text-[#4B3621] mt-2">
            Explore by Category
          </h2>

          <p className="text-[#796653] mt-3">
            Pilih kategori dan temukan hidangan favoritmu.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          {categories.map((category) => (
            <button
              key={category.name}
              onClick={() => setSelectedCategory(category.name)}
              className={`border rounded-2xl p-7 text-center transition duration-300 hover:-translate-y-1 ${
                selectedCategory === category.name
                  ? "bg-[#6F4E37] border-[#6F4E37] text-white"
                  : "bg-white border-[#E8D8C3] text-[#4B3621] hover:bg-[#E8D8C3]"
              }`}
            >
              <span className="text-5xl block mb-4">
                {category.icon}
              </span>

              <span className="font-bold">
                {category.name}
              </span>
            </button>
          ))}
        </div>

        <div className="text-center mt-6">
          <button
            onClick={() => setSelectedCategory("")}
            className="text-[#8B5E3C] underline hover:text-[#4B3621]"
          >
            Lihat Semua Kategori
          </button>
        </div>
      </section>

      {/* OUR RECIPES */}
      <section id="recipes" className="py-14">

        <div className="text-center mb-8">
          <p className="text-[#A07856] tracking-widest text-sm font-semibold">
            DISCOVER SOMETHING DELICIOUS
          </p>

          <h2 className="text-3xl font-bold text-[#4B3621] mt-2">
            Our Recipes
          </h2>

          <p className="text-[#796653] mt-2">
            Temukan resep favoritmu di sini.
          </p>
        </div>

        {/* SEARCH AND CATEGORY */}
        <div className="flex flex-col sm:flex-row gap-3 mb-8">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari resep..."
            className="flex-1 bg-white border border-[#E8D8C3] rounded-full px-5 py-3 outline-none focus:ring-2 focus:ring-[#A07856]"
          />

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-white border border-[#E8D8C3] rounded-full px-5 py-3 text-[#6F4E37] outline-none"
          >
            <option value="">Semua Kategori</option>
            {categories.map((category) => (
              <option key={category.name} value={category.name}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        <p className="text-sm text-[#796653] mb-5">
          {filteredRecipes.length} resep ditemukan
        </p>

        {/* RECIPE CARDS */}
        {filteredRecipes.length === 0 ? (
          <div className="bg-[#E8D8C3] rounded-2xl p-10 text-center">
            <p className="text-[#6F4E37]">
              Resep tidak ditemukan.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredRecipes.map((recipe) => (
              <div
                key={recipe.id}
                className="bg-white rounded-2xl overflow-hidden shadow-sm border border-[#E8D8C3] hover:shadow-lg transition"
              >
                <div className="h-40 bg-[#E8D8C3] flex items-center justify-center">
                  <span className="text-6xl">🍽️</span>
                </div>

                <div className="p-5">
                  <p className="text-xs font-semibold text-[#8B5E3C] mb-2">
                    {recipe.category?.name || "Tanpa kategori"}
                  </p>

                  <h3 className="text-xl font-bold text-[#4B3621]">
                    {recipe.title}
                  </h3>

                  <p className="text-sm text-[#796653] mt-2">
                    {recipe.description || "Tidak ada deskripsi."}
                  </p>

                  <Link
                    to={`/recipe/${recipe.id}`}
                    className="block text-center bg-[#6F4E37] text-white rounded-full py-2.5 mt-5 hover:bg-[#4B3621] transition"
                  >
                    View Recipe
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

    </div>
  );
}
