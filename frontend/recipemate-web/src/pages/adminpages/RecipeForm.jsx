import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import apiClient from "../../utils/apiClient";
import toast from "react-hot-toast";

export default function RecipeForm() {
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

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const response = await apiClient.get("/categories");
      return response.data.data;
    },
  });

  const addRecipe = useMutation({
    mutationFn: async (newRecipe) => {
      const response = await apiClient.post("/recipes", newRecipe);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recipes"] });
      toast.success("Resep berhasil ditambahkan!");
      navigate("/admin/dashboard");
    },
    onError: () => {
      toast.error("Gagal menambahkan resep.");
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

    addRecipe.mutate({
      ...formData,
      cooking_time: formData.cooking_time
        ? Number(formData.cooking_time)
        : null,
      servings: formData.servings
        ? Number(formData.servings)
        : null,
    });
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">
        Tambah Resep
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
            placeholder="Contoh: Nasi Goreng"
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
            placeholder="Masukkan bahan-bahan resep"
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
            placeholder="Masukkan langkah-langkah memasak"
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

        <button
          type="submit"
          disabled={addRecipe.isPending}
          className="bg-orange-600 text-white px-5 py-3 rounded-lg hover:bg-orange-700 disabled:opacity-50"
        >
          {addRecipe.isPending ? "Menyimpan..." : "Simpan Resep"}
        </button>
      </form>
    </div>
  );
}
