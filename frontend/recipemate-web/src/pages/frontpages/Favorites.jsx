import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import apiClient from "../../utils/apiClient";
import useDocumentTitle from "../../hooks/useDocumentTitle";

const getImageUrl = (image) => {
  if (!image) return null;
  return image.startsWith("http")
    ? image
    : `http://127.0.0.1:8000/storage/${image}`;
};

export default function Favorites() {
  useDocumentTitle(
    "Resep Favorit Saya | RecipeMate",
    "Kumpulan resep masakan favorit yang telah kamu simpan di RecipeMate."
  );

  const queryClient = useQueryClient();

  const {
    data: favorites = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["favorites"],
    queryFn: async () => {
      const response = await apiClient.get("/favorites");
      return response.data.data;
    },
  });

  const removeFavorite = useMutation({
    mutationFn: async (id) => {
      await apiClient.delete(`/favorites/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["favorites"] });
      toast.success("Resep dihapus dari favorit.");
    },
    onError: () => {
      toast.error("Gagal menghapus resep favorit.");
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-[#796653]">
        Memuat resep favorit...
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-red-600">
        Gagal mengambil resep favorit.
      </div>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-6 py-10 md:py-14">
      {/* Header */}
      <div className="mb-10">
        <p className="text-sm font-semibold tracking-widest uppercase text-[#A17B5B] mb-3">
          Your Collection
        </p>

        <h1 className="text-3xl md:text-4xl font-bold text-[#4B3621]">
          My Favorite Recipes
        </h1>

        <p className="text-[#796653] mt-3 max-w-xl">
          All the recipes you love, saved in one place.
        </p>
      </div>

      {/* Favorite Count */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-[#4B3621]">
          Saved Recipes
        </h2>

        <span className="text-sm text-[#796653]">
          {favorites.length} {favorites.length === 1 ? "recipe" : "recipes"}
        </span>
      </div>

      {/* Empty State */}
      {favorites.length === 0 ? (
        <div className="bg-[#EDE2D3] rounded-3xl px-6 py-16 text-center">
          <div className="text-5xl mb-5">♡</div>

          <h3 className="text-xl font-bold text-[#4B3621]">
            No Favorites Yet
          </h3>

          <p className="text-[#796653] mt-2 mb-6">
            You haven't saved any recipes yet. Explore and find something delicious!
          </p>

          <Link
            to="/"
            className="inline-block bg-[#795C3A] hover:bg-[#60472D] text-white px-6 py-3 rounded-full font-semibold transition"
          >
            Explore Recipes
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {favorites.map((favorite) => {
            const recipe = favorite.recipe;

            if (!recipe) return null;

            const imageUrl = getImageUrl(recipe.image);

            return (
              <div
                key={favorite.id}
                className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition duration-300 group"
              >
                {/* Recipe Image */}
                <div className="h-52 bg-[#EDE2D3] flex items-center justify-center relative overflow-hidden">
                  {imageUrl ? (
                    <img
                      src={imageUrl}
                      alt={recipe.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  ) : (
                    <span className="text-7xl group-hover:scale-110 transition duration-300">
                      🍲
                    </span>
                  )}

                  <button
                    onClick={() => removeFavorite.mutate(favorite.id)}
                    disabled={removeFavorite.isPending}
                    title="Remove from favorites"
                    className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center text-red-500 hover:bg-red-50 transition disabled:opacity-50"
                  >
                    <span className="text-xl">♥</span>
                  </button>
                </div>

                {/* Recipe Information */}
                <div className="p-5">
                  <span className="inline-block text-xs font-semibold bg-[#F5EFE6] text-[#795C3A] px-3 py-1 rounded-full mb-3">
                    {recipe.category?.name || "Recipe"}
                  </span>

                  <h3 className="text-lg font-bold text-[#4B3621] mb-2 line-clamp-1">
                    {recipe.title}
                  </h3>

                  <p className="text-sm text-[#796653] leading-relaxed line-clamp-2 min-h-10">
                    {recipe.description || "A delicious recipe waiting to be tried."}
                  </p>

                  <div className="flex items-center justify-between mt-6 pt-4 border-t border-[#EFE6DB]">
                    <Link
                      to={`/recipe/${recipe.id}`}
                      className="text-sm font-semibold text-[#795C3A] hover:text-[#4B3621] transition"
                    >
                      View Recipe →
                    </Link>

                    <span className="text-xs text-[#A18B75]">
                      ♥ Favorite
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}