import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import apiClient from "../../utils/apiClient";

export default function Favorites() {
  const queryClient = useQueryClient();

  const {
    data: favorites,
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
    },
  });

  if (isLoading) {
    return <p>Memuat resep favorit...</p>;
  }

  if (error) {
    return <p className="text-red-600">Gagal mengambil resep favorit.</p>;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">
        Resep Favorit
      </h1>

      {favorites.length === 0 ? (
        <p className="text-gray-600">
          Belum ada resep favorit.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {favorites.map((favorite) => (
            <div
              key={favorite.id}
              className="border rounded-lg p-4 shadow"
            >
              <h2 className="font-semibold">
                {favorite.recipe?.title}
              </h2>

              <p className="text-gray-600 mt-2">
                {favorite.recipe?.description || "Tidak ada deskripsi."}
              </p>

              <Link
                to={`/recipe/${favorite.recipe?.id}`}
                className="text-orange-600 hover:underline mt-3 block"
              >
                Lihat Detail
              </Link>

              <button
                onClick={() => removeFavorite.mutate(favorite.id)}
                disabled={removeFavorite.isPending}
                className="bg-red-600 text-white px-4 py-2 rounded-lg mt-3 hover:bg-red-700 disabled:opacity-50"
              >
                Hapus Favorit
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
