import { useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import toast from "react-hot-toast";
import useRecipeStore from "../../store/useRecipeStore";

import { useRecipes } from "../../utils/RecipeContext";
import { useAuth } from "../../contexts/AuthContext";
import apiClient from "../../utils/apiClient";
import useDocumentTitle from "../../hooks/useDocumentTitle";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const resolveRecipeImage = (imagePath) => {
  if (!imagePath) return null;
  if (imagePath.startsWith("http")) return imagePath;
  const cleanPath = imagePath.replace(/^\/+/, "");
  if (cleanPath.startsWith("images/") || cleanPath.startsWith("storage/")) {
    return `${API_BASE_URL}/${cleanPath}`;
  }
  return `${API_BASE_URL}/storage/${cleanPath}`;
};

const createSlug = (name) => {
  return name
    .toLowerCase()
    .trim()
    .replace(/&/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
};

export default function Dashboard() {
  const navigate = useNavigate();
  const { slug } = useParams();
  const queryClient = useQueryClient();

  const {
    searchTerm,
    setSearchTerm,
    selectedCategory,
    setSelectedCategory,
  } = useRecipeStore();

  const { recipes, isLoading, error } = useRecipes();
  const { user, isAuthenticated } = useAuth();

  const stripHtml = (html) => {
    if (!html) return "";

    const doc = new DOMParser().parseFromString(
      html,
      "text/html"
    );

    return (doc.body.textContent || "")
      .replace(/\u00a0/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  };

  // Mengambil kategori dari database
  const {
    data: categoriesResponse,
    isLoading: categoriesLoading,
  } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const response = await apiClient.get("/categories");
      return response.data;
    },
  });

  const categoryList = Array.isArray(categoriesResponse?.data)
    ? categoriesResponse.data
    : Array.isArray(categoriesResponse?.data?.data)
      ? categoriesResponse.data.data
      : [];

  // Menentukan kategori berdasarkan URL
  const activeCategory = slug
    ? categoryList.find(
        (category) =>
          (category.slug || createSlug(category.name)) === slug
      )?.name || ""
    : "";

  // Sinkronisasi kategori URL dengan Zustand
  useEffect(() => {
    if (categoriesLoading) return;

    setSelectedCategory(activeCategory);
  }, [
    slug,
    categoriesLoading,
    categoriesResponse,
    activeCategory,
    setSelectedCategory,
  ]);

  // Dynamic SEO berdasarkan kategori
  useDocumentTitle(
    activeCategory
      ? `Resep ${activeCategory} | RecipeMate`
      : "RecipeMate - Good Food, Good Mood",
    activeCategory
      ? `Temukan berbagai resep ${activeCategory.toLowerCase()} praktis dan lezat di RecipeMate.`
      : "Temukan inspirasi masakan rumahan setiap hari berdasarkan kategori bahan makanan atau tanya asisten AI RecipeMate."
  );

  // Mengambil favorit pengguna
  const {
    data: favorites = [],
    isLoading: favoritesLoading,
  } = useQuery({
    queryKey: ["favorites", user?.id],
    queryFn: async () => {
      const response = await apiClient.get("/favorites");

      return Array.isArray(response.data.data)
        ? response.data.data
        : [];
    },
    enabled: isAuthenticated,
  });

  // Menambah atau menghapus favorit
  const toggleFavorite = useMutation({
    mutationFn: async (recipe) => {
      const existingFavorite = favorites.find(
        (favorite) => favorite.recipe_id === recipe.id
      );

      if (existingFavorite) {
        await apiClient.delete(
          `/favorites/${existingFavorite.id}`
        );

        return "removed";
      }

      await apiClient.post("/favorites", {
        recipe_id: recipe.id,
      });

      return "added";
    },

    onSuccess: (result) => {
      queryClient.invalidateQueries({
        queryKey: ["favorites"],
      });

      toast.success(
        result === "added"
          ? "Resep berhasil ditambahkan ke favorit!"
          : "Resep dihapus dari favorit."
      );
    },

    onError: (error) => {
      toast.error(
        error.response?.data?.message ||
          "Gagal memperbarui favorit."
      );
    },
  });

  // Navigasi kategori sekaligus mengubah URL
  const handleCategoryClick = (category) => {
    if (category.name === "Semua") {
      setSelectedCategory("");
      navigate("/");
      return;
    }

    const categorySlug =
      category.slug || createSlug(category.name);

    setSelectedCategory(category.name);
    navigate(`/categories/${categorySlug}`);
  };

  // Scroll ke daftar resep
  const scrollToRecipes = () => {
    document.getElementById("recipes")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  // Menangani klik favorit
  const handleFavoriteClick = (recipe) => {
    if (!isAuthenticated) {
      toast.error(
        "Silakan login terlebih dahulu untuk menyimpan favorit."
      );

      navigate("/login");
      return;
    }

    toggleFavorite.mutate(recipe);
  };

  // Ikon dan warna kategori
  const categoryStyles = {
    Daging: {
      icon: "🥩",
      background: "bg-[#F3D9D0]",
    },
    "Makanan Laut": {
      icon: "🦐",
      background: "bg-[#F5E3C8]",
    },
    Sayuran: {
      icon: "🥬",
      background: "bg-[#E3EAD8]",
    },
    Telur: {
      icon: "🥚",
      background: "bg-[#EAE0F0]",
    },
    "Tahu & Tempe": {
      icon: "🫘",
      background: "bg-[#EAE0F0]",
    },
    "Telur, Tahu & Tempe": {
      icon: "🥚",
      background: "bg-[#EAE0F0]",
    },
    "Nasi & Mie": {
      icon: "🍜",
      background: "bg-[#F3DCD8]",
    },
  };

  // Kategori Semua dan kategori database
  const categories = [
    {
      name: "Semua",
      icon: "🍽️",
      background: "bg-[#F3E5D5]",
    },
    ...categoryList.map((category) => ({
      ...category,
      ...(categoryStyles[category.name] || {
        icon: "🍽️",
        background: "bg-[#F3E5D5]",
      }),
    })),
  ];

  if (isLoading || categoriesLoading) {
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

  // Data resep
  const recipeList = Array.isArray(recipes?.data?.data)
    ? recipes.data.data
    : [];

  // Filter pencarian dan kategori
  const filteredRecipes = recipeList.filter((recipe) => {
    const title = (recipe.title || "").toLowerCase();
    const keyword = (searchTerm || "").toLowerCase();

    const matchesSearch = title.includes(keyword);

    const recipeCategoryName = (
      recipe.category?.name || ""
    ).trim().toLowerCase();

    const selectedCategoryName = (
      activeCategory || ""
    ).trim().toLowerCase();

    const matchesCategory =
      !selectedCategoryName ||
      recipeCategoryName === selectedCategoryName;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="max-w-6xl mx-auto px-6 md:px-10">

      {/* HERO SECTION */}
      <section className="relative isolate min-h-[400px] overflow-hidden rounded-3xl bg-[#E8D8C3]">
        <img
          src="/images/bahan.jpg"
          alt="Hidangan makanan"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />

        <div className="absolute inset-0 bg-gradient-to-r from-[#F0E4D5] via-[#F5EFE6]/95 via-45% to-transparent md:w-[72%]" />

        <div className="relative z-10 flex min-h-[400px] items-center px-7 py-10 md:px-12">
          <div className="max-w-xl">
            {user && (
              <p className="mb-3 text-xl font-semibold text-[#8B5E3C] md:text-2xl">
                Halo, {user.name}!
              </p>
            )}

            <p className="mb-4 text-sm font-semibold tracking-[0.25em] text-[#A07856]">
              COOK SOMETHING DELICIOUS
            </p>

            <h1 className="text-4xl font-bold leading-tight text-[#4B3621] md:text-6xl">
              Good Food,
              <br />
              Good Mood.
            </h1>

            <p className="mt-5 max-w-md leading-relaxed text-[#796653]">
              Temukan inspirasi masakan setiap hari. Dari hidangan sederhana hingga
              makanan favorit yang bisa kamu buat sendiri di rumah.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={scrollToRecipes}
                className="inline-flex items-center justify-center rounded-full bg-[#6F4E37] px-7 py-3 text-white transition hover:bg-[#4B3621]"
              >
                Browse Recipes
              </button>

              <Link
                to="/generate"
                className="rounded-full border border-[#8B6548] bg-[#FFF9F1] px-8 py-4 text-[#5A3E2B] hover:bg-[#F3E5D5] transition-colors"
              >
                <span>💬</span>
                Chat RecipeMate AI
              </Link>
            </div>

            <p className="mt-4 max-w-md text-sm text-[#796653]">
              Ask AI about your ingredients, discover new recipes, and get cooking tips
              through conversation!
            </p>
          </div>
        </div>
      </section>

      {/* OUR RECIPES */}
      <section
        id="recipes"
        className="pt-10 pb-8 md:pt-12 md:pb-10 scroll-mt-6"
      >
        <div className="text-center mb-6">
          <h2 className="text-3xl font-bold text-[#4B3621]">
            Resep Kami
          </h2>

          <p className="text-[#796653] mt-2">
            Temukan inspirasi masakan yang sesuai dengan seleramu.
          </p>
        </div>

        {/* SEARCH BAR */}
        <div className="relative mb-4 max-w-3xl mx-auto">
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
        <div className="flex flex-wrap justify-center gap-5 sm:gap-8 mb-6">
          {categories.map((category) => {
            const isSelected =
              category.name === "Semua"
                ? !activeCategory
                : activeCategory === category.name;

            return (
              <button
                key={category.id ?? category.name}
                type="button"
                onClick={() => handleCategoryClick(category)}
                aria-pressed={isSelected}
                className="group flex min-w-[68px] flex-col items-center gap-2"
              >
                <span
                  className={`flex h-12 w-12 items-center justify-center rounded-xl text-2xl transition duration-200 ${
                    isSelected
                      ? "bg-[#6F4E37] shadow-sm scale-105"
                      : `${category.background} group-hover:scale-105 group-hover:shadow-sm`
                  }`}
                >
                  {category.icon}
                </span>

                <span
                  className={`text-sm font-medium transition ${
                    isSelected
                      ? "text-[#6F4E37]"
                      : "text-[#796653] group-hover:text-[#4B3621]"
                  }`}
                >
                  {category.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* RECIPE COUNT */}
        <div className="mb-3">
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
              type="button"
              onClick={() => {
                setSearchTerm("");
                setSelectedCategory("");
                navigate("/");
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
              const imageUrl = resolveRecipeImage(recipe.image);
              const recipeSlug =
                recipe.slug ||
                (recipe.title ? createSlug(recipe.title) : recipe.id);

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
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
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

                    <p className="min-w-0 w-full text-sm text-[#796653] mt-2 line-clamp-3 break-words [overflow-wrap:anywhere]">
                      {stripHtml(recipe.description) || "Tidak ada deskripsi."}
                    </p>

                    {recipeSlug ? (
                      <Link
                        to={`/recipe/${recipeSlug}`}
                        className="block text-center bg-[#6F4E37] text-white rounded-full py-2.5 mt-5 hover:bg-[#4B3621] transition"
                      >
                        View Recipe
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled
                        title="Resep ini belum memiliki slug."
                        className="block w-full text-center bg-gray-300 text-gray-600 rounded-full py-2.5 mt-5 cursor-not-allowed"
                      >
                        URL Resep Belum Tersedia
                      </button>
                    )}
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
