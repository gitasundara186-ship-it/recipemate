import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "../../utils/apiClient";
import toast from "react-hot-toast";

export default function RecipeEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category_id: "",
    ingredients: "",
    instructions: "",
    cooking_time: "",
    servings: "",
  });

  const { data: recipe, isLoading } = useQuery({
    queryKey: ["recipe", id],
    queryFn: async () => {
      const response = await apiClient.get(`/recipes/${id}`);
      return response.data.data;
    },
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const response = await apiClient.get("/categories");
      return response.data.data;
    },
  });

  useEffect(() => {
    if (recipe) {
      setFormData({
        title: recipe.title || "",
        description: recipe.description || "",
        category_id: recipe.category_id || "",
        ingredients: recipe.ingredients || "",
        instructions: recipe.instructions || "",
        cooking_time: recipe.cooking_time || "",
        servings: recipe.servings || "",
      });
    }
  }, [recipe]);

  const updateRecipe = useMutation({
    mutationFn: async (updatedRecipe) => {
      const response = await apiClient.put(
        `/recipes/${id}`,
        updatedRecipe
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recipes"] });
      queryClient.invalidateQueries({ queryKey: ["admin-recipes"] });
      queryClient.invalidateQueries({ queryKey: ["recipe", id] });
      toast.success("Resep berhasil diperbarui!");
      navigate("/admin/dashboard");
    },
    onError: () => {
      toast.error("Gagal memperbarui resep.");
    },
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    updateRecipe.mutate({
      ...formData,
      cooking_time: formData.cooking_time
        ? Number(formData.cooking_time)
        : null,
      servings: formData.servings
        ? Number(formData.servings)
        : null,
    });
  };

  if (isLoading) {
    return <p className="p-6">Memuat data resep...</p>;
  }

  if (!recipe) {
    return <p className="p-6 text-red-600">Resep tidak ditemukan.</p>;
  }

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-2xl mx-auto bg-white rounded-xl shadow p-6">
        <h1 className="text-2xl font-bold mb-6">
          Edit Resep
        </h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block font-medium mb-2">Nama Resep</label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              required
              className="w-full border rounded-lg p-3"
            />
          </div>

          <div>
            <label className="block font-medium mb-2">Deskripsi</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              className="w-full border rounded-lg p-3"
              rows="2"
            />
          </div>

          <div>
            <label className="block font-medium mb-2">Kategori</label>
            <select
              name="category_id"
              value={formData.category_id}
              onChange={handleChange}
              required
              className="w-full border rounded-lg p-3"
            >
              <option value="">Pilih Kategori</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-medium mb-2">Bahan-bahan</label>
            <textarea
              name="ingredients"
              value={formData.ingredients}
              onChange={handleChange}
              required
              className="w-full border rounded-lg p-3"
              rows="4"
            />
          </div>

          <div>
            <label className="block font-medium mb-2">Cara Membuat</label>
            <textarea
              name="instructions"
              value={formData.instructions}
              onChange={handleChange}
              required
              className="w-full border rounded-lg p-3"
              rows="4"
            />
          </div>

          <div>
            <label className="block font-medium mb-2">
              Waktu Memasak (menit)
            </label>
            <input
              type="number"
              name="cooking_time"
              value={formData.cooking_time}
              onChange={handleChange}
              min="1"
              className="w-full border rounded-lg p-3"
            />
          </div>

          <div>
            <label className="block font-medium mb-2">Jumlah Porsi</label>
            <input
              type="number"
              name="servings"
              value={formData.servings}
              onChange={handleChange}
              min="1"
              className="w-full border rounded-lg p-3"
            />
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={updateRecipe.isPending}
              className="bg-orange-600 text-white px-5 py-3 rounded-lg hover:bg-orange-700 disabled:opacity-50"
            >
              {updateRecipe.isPending ? "Menyimpan..." : "Simpan Perubahan"}
            </button>

            <button
              type="button"
              onClick={() => navigate("/admin/dashboard")}
              className="bg-gray-500 text-white px-5 py-3 rounded-lg hover:bg-gray-600"
            >
              Batal
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
