import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import apiClient from "../../utils/apiClient";
import useDocumentTitle from "../../hooks/useDocumentTitle";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const resolveRecipeImage = (image) => {
  if (!image) return null;
  if (image.startsWith("http")) return image;
  const cleanPath = image.replace(/^\/+/, "");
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

const getRecipeSlug = (recipe) => {
  return recipe.slug || (recipe.title ? createSlug(recipe.title) : String(recipe.id));
};

export default function RecipeList() {
  useDocumentTitle(
    "Kelola Resep | Admin RecipeMate",
    "Daftar dan pengelolaan seluruh data resep masakan di RecipeMate."
  );

  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  const loadRecipes = async () => {
    try {
      const res = await apiClient.get("/recipes");
      setRecipes(res.data.data?.data ?? res.data.data ?? []);
    } catch (error) {
      console.error("Gagal memuat resep:", error);
      toast.error("Gagal memuat daftar resep.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecipes();
  }, []);

  const handleDelete = async (item) => {
    const confirmed = window.confirm(
      `Yakin ingin menghapus resep "${item.title}"?`
    );

    if (!confirmed) return;

    const identifier = getRecipeSlug(item);

    try {
      setDeletingId(item.id);

      const response = await apiClient.delete(`/recipes/${identifier}`);

      setRecipes((previousRecipes) =>
        previousRecipes.filter((recipe) => recipe.id !== item.id)
      );

      toast.success(
        response.data.message || "Resep berhasil dihapus."
      );
    } catch (error) {
      console.error("Gagal menghapus resep:", error);

      toast.error(
        error.response?.data?.message ||
          "Resep gagal dihapus. Silakan coba lagi."
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-[#4A3423]">
            Kelola Resep
          </h2>
          <p className="text-sm text-[#7D6B5D]">
            Tambah, edit, dan unggah foto masakan.
          </p>
        </div>

        <Link
          to="/admin/recipes/create"
          className="bg-[#5C3D28] hover:bg-[#4A3423] text-white text-sm font-medium px-5 py-2.5 rounded-xl transition"
        >
          + Tambah Resep
        </Link>
      </div>

      <div className="bg-white border border-[#EAE2D6] rounded-2xl overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead className="bg-[#FAF6F0] border-b border-[#EAE2D6] text-xs uppercase text-[#7D6B5D]">
            <tr>
              <th className="py-3.5 px-5">Gambar</th>
              <th className="py-3.5 px-5">Nama Resep</th>
              <th className="py-3.5 px-5">Kategori</th>
              <th className="py-3.5 px-5">Waktu</th>
              <th className="py-3.5 px-5 text-right">Aksi</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#F0E8DC] text-sm">
            {loading ? (
              <tr>
                <td colSpan="5" className="py-8 text-center text-[#7D6B5D]">
                  Memuat resep...
                </td>
              </tr>
            ) : recipes.length === 0 ? (
              <tr>
                <td colSpan="5" className="py-8 text-center text-[#7D6B5D]">
                  Belum ada resep.
                </td>
              </tr>
            ) : (
              recipes.map((item) => {
                const imageUrl = resolveRecipeImage(item.image);
                const recipeSlug = getRecipeSlug(item);

                return (
                  <tr key={item.id} className="hover:bg-[#FDFBF7]">
                    <td className="py-3 px-5">
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt={item.title}
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                          className="w-14 h-14 object-cover rounded-xl border border-[#EAE2D6]"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-xl bg-[#F5EFE6] border border-[#EAE2D6] flex items-center justify-center text-xs text-[#9C8B7D]">
                          No Img
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-5 font-semibold text-[#4A3423]">
                      {item.title}
                    </td>

                    <td className="py-3 px-5 text-[#7D6B5D]">
                      {item.category?.name ?? "-"}
                    </td>

                    <td className="py-3 px-5 text-[#7D6B5D]">
                      {item.cooking_time
                        ? `${item.cooking_time} menit`
                        : "-"}
                    </td>

                    <td className="py-3 px-5 text-right space-x-2">
                      <Link
                        to={`/admin/recipes/edit/${recipeSlug}`}
                        className="inline-block px-3.5 py-1.5 rounded-lg bg-[#EFE7DC] hover:bg-[#E2D5C3] text-[#4A3423] font-medium transition"
                      >
                        Edit
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        disabled={deletingId === item.id}
                        className="px-3.5 py-1.5 rounded-lg bg-[#FBEAE8] hover:bg-[#F5D3CF] text-[#A64438] font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {deletingId === item.id ? "Menghapus..." : "Hapus"}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
