import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

import { useRecipes } from "../../utils/RecipeContext";
import { useAuth } from "../../contexts/AuthContext";
import apiClient from "../../utils/apiClient";

export default function Dashboard() {
  const {
    searchTerm,
    setSearchTerm,
    selectedCategory,
    setSelectedCategory,
  } = useOutletContext();

  const { recipes, isLoading, error } = useRecipes();
  const { user, isAuthenticated } = useAuth();

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Mengambil daftar favorit dari database
  const {
    data: favorites = [],
    isLoading: favoritesLoading,
  } = useQuery({
    queryKey: ["favorites", user?.id],
    queryFn: async () => {
      const response = await apiClient.get("/favorites");
      return response.data.data;
    },
    enabled: isAuthenticated,
  });

  // Menambahkan atau menghapus favorit
  const toggleFavorite = useMutation({
    mutationFn: async (recipe) => {
      const existingFavorite = favorites.find(
        (favorite) => favorite.recipe_id === recipe.id
      );

      if (existingFavorite) {
        await apiClient.delete(`/favorites/${existingFavorite.id}`);
        return "removed";
      }

      await apiClient.post("/favorites", {
        recipe_id: recipe.id,
      });

      return "added";
    },

    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["favorites"] });

      if (result === "added") {
        toast.success("Resep berhasil ditambahkan ke favorit!");
      } else {
        toast.success("Resep dihapus dari favorit.");
      }
    },

    onError: (error) => {
      toast.error(
        error.response?.data?.message || "Gagal memperbarui favorit."
      );
    },
  });

  const scrollToRecipes = () => {
    const scroll = () => {
      document.getElementById("recipes")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    };

    if (window.location.pathname !== "/") {
      navigate("/");
      setTimeout(scroll, 300);
    } else {
      scroll();
    }
  };

  const handleFavoriteClick = (recipe) => {
    if (!isAuthenticated) {
      toast.error("Silakan login terlebih dahulu untuk menyimpan favorit.");
      navigate("/login");
      return;
    }

    toggleFavorite.mutate(recipe);
  };

  const categories = [
    { name: "Semua", value: "" },
    { name: "Daging", value: "Daging" },
    { name: "Makanan Laut", value: "Makanan Laut" },
    { name: "Sayuran", value: "Sayuran" },
    { name: "Telur, Tahu & Tempe", value: "Telur, Tahu & Tempe" },
    { name: "Nasi & Mie", value: "Nasi & Mie" },
  ];

  const getImageUrl = (image) => {
    if (!image) return null;
    return image.startsWith("http")
      ? image
      : `http://127.0.0.1:8000/storage/${image}`;
  };

  if (isLoading) {
    return <p className="p-8 text-[#6F4E37]">Memuat resep...</p>;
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

  return (
    <div className="max-w-6xl mx-auto px-6 md:px-10">

      {/* HERO SECTION */}
      <section className="grid md:grid-cols-2 items-center gap-8 pt-8 md:pt-10 pb-6 md:pb-10">
        <div>
          {user && (
            <p className="text-xl md:text-2xl font-semibold text-[#8B5E3C] mb-3">
              Halo, {user.name}!
            </p>
          )}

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

          <div className="flex flex-wrap gap-3 mt-7">
            <button
              type="button"
              onClick={scrollToRecipes}
              className="inline-flex items-center justify-center bg-[#6F4E37] text-white px-7 py-3 rounded-full hover:bg-[#4B3621] transition"
            >
              Browse Recipes
            </button>

            <Link
              to="/generate"
              className="inline-flex items-center justify-center gap-2 border border-[#8B5E3C] text-[#8B5E3C] px-7 py-3 rounded-full hover:bg-[#E8D8C3] transition"
            >
              <span>💬</span>
              Chat with RecipeMate AI
            </Link>
          </div>

          <p className="text-sm text-[#796653] mt-4 max-w-md">
            Ask AI about your ingredients, discover new recipes,
            and get cooking tips through conversation!
          </p>
        </div>

        <div className="h-[280px] md:h-[400px] overflow-hidden rounded-3xl">
          <img
            src="https://images.unsplash.com/photo-1547592180-85f173990554?w=1000"
            alt="Hidangan makanan"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* WHY CHOOSE RECIPEMATE */}
      <section className="py-8 md:py-10">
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

      {/* OUR RECIPES */}
      <section id="recipes" className="py-8 md:py-10 scroll-mt-6">
        <div className="text-center mb-8">
          <p className="text-[#A07856] tracking-widest text-sm font-semibold">
            DISCOVER SOMETHING DELICIOUS
          </p>

          <h2 className="text-3xl font-bold text-[#4B3621] mt-2">
            Our Recipes
          </h2>

          <p className="text-[#796653] mt-2">
            Temukan inspirasi masakan yang sesuai dengan seleramu.
          </p>
        </div>

        {/* SEARCH BAR */}
        <div className="relative mb-6 max-w-3xl mx-auto">
          <span className="absolute left-5 top-1/2 -translate-y-1/2 text-[#8B5E3C] text-xl">
            🔍
          </span>

          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search for recipes..."
            className="w-full bg-white border border-[#E8D8C3] rounded-full pl-14 pr-6 py-4 text-[#4B3621] outline-none focus:ring-2 focus:ring-[#A07856] shadow-sm"
          />
        </div>

        {/* CATEGORY FILTER */}
        <div className="flex flex-wrap justify-center gap-3 mb-10">
          {categories.map((category) => (
            <button
              key={category.name}
              onClick={() => setSelectedCategory(category.value)}
              className={`px-6 py-2.5 rounded-full font-medium text-sm transition duration-200 ${
                selectedCategory === category.value
                  ? "bg-[#6F4E37] text-white shadow-sm"
                  : "bg-white border border-[#E8D8C3] text-[#6F4E37] hover:bg-[#E8D8C3]"
              }`}
            >
              {category.name}
            </button>
          ))}
        </div>

        {/* RECIPE COUNT */}
        <div className="mb-5">
          <p className="text-sm text-[#796653]">
            {filteredRecipes.length} recipes found
          </p>
        </div>

        {/* RECIPE CARDS */}
        {filteredRecipes.length === 0 ? (
          <div className="bg-[#E8D8C3] rounded-2xl p-10 text-center">
            <span className="text-5xl block mb-4">🍽️</span>

            <h3 className="text-xl font-bold text-[#4B3621]">
              No Recipes Found
            </h3>

            <p className="text-[#6F4E37] mt-2">
              Coba gunakan kata kunci atau kategori lainnya.
            </p>

            <button
              onClick={() => {
                setSearchTerm("");
                setSelectedCategory("");
              }}
              className="mt-5 bg-[#6F4E37] text-white px-6 py-2.5 rounded-full hover:bg-[#4B3621] transition"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredRecipes.map((recipe) => {
              const favorite = favorites.find(
                (item) => item.recipe_id === recipe.id
              );

              const isFavorite = !!favorite;
              const imageUrl = getImageUrl(recipe.image);

              return (
                <div
                  key={recipe.id}
                  className="bg-white rounded-2xl overflow-hidden shadow-sm border border-[#E8D8C3] hover:shadow-lg transition"
                >
                  <div className="h-48 bg-[#E8D8C3] flex items-center justify-center relative overflow-hidden">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={recipe.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-6xl">🍽️</span>
                    )}

                    <button
                      type="button"
                      onClick={() => handleFavoriteClick(recipe)}
                      disabled={
                        toggleFavorite.isPending ||
                        (isAuthenticated && favoritesLoading)
                      }
                      aria-label={
                        isFavorite
                          ? "Hapus dari favorit"
                          : "Tambahkan ke favorit"
                      }
                      className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white shadow-md flex items-center justify-center hover:scale-110 transition disabled:opacity-50"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill={isFavorite ? "#C65D57" : "none"}
                        stroke={isFavorite ? "#C65D57" : "#8B5E3C"}
                        strokeWidth="2"
                        className="w-5 h-5"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z"
                        />
                      </svg>
                    </button>
                  </div>

                  <div className="p-5">
                    <p className="text-xs font-semibold text-[#8B5E3C] mb-2 uppercase tracking-wide">
                      {recipe.category?.name || "Tanpa kategori"}
                    </p>

                    <h3 className="text-xl font-bold text-[#4B3621]">
                      {recipe.title}
                    </h3>

                    <p className="text-sm text-[#796653] mt-2 line-clamp-3">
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
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}