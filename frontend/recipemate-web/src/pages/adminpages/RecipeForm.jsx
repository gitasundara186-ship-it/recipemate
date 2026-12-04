import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import apiClient from "../../utils/apiClient";
import toast from "react-hot-toast";
import useDocumentTitle from "../../hooks/useDocumentTitle";

export default function RecipeForm() {
  useDocumentTitle(
  "Tambah Resep Baru | Admin RecipeMate",
  "Formulir penambahan resep masakan baru beserta bahan dan langkah memasak."
  );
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
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const response = await apiClient.get("/categories");
      return response.data.data;
    },
  });

  const addRecipe = useMutation({
    mutationFn: async (payload) => {
      const response = await apiClient.post("/recipes", payload, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recipes"] });
      toast.success("Resep berhasil ditambahkan!");
      navigate("/admin/recipes");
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

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const payload = new FormData();
    payload.append("title", formData.title);
    if (formData.description) payload.append("description", formData.description);
    if (formData.category_id) payload.append("category_id", formData.category_id);
    payload.append("ingredients", formData.ingredients);
    payload.append("instructions", formData.instructions);
    if (formData.cooking_time) payload.append("cooking_time", Number(formData.cooking_time));
    if (formData.servings) payload.append("servings", Number(formData.servings));
    if (imageFile) payload.append("image", imageFile);

    addRecipe.mutate(payload);
  };

  return (
    <div className="max-w-2xl mx-auto bg-white border border-[#EAE2D6] rounded-2xl p-8">
      <h1 className="text-2xl font-bold text-[#4A3423] mb-6">Tambah Resep</h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-[#4A3423] mb-1.5">
            Foto Masakan
          </label>
          <input
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            className="w-full border border-[#EAE2D6] rounded-xl p-2.5 text-sm bg-[#FDFBF7]"
          />
          {previewUrl && (
            <img
              src={previewUrl}
              alt="Preview"
              className="mt-3 w-40 h-40 object-cover rounded-xl border border-[#EAE2D6]"
            />
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-[#4A3423] mb-1.5">
            Nama Resep
          </label>
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleChange}
            required
            className="w-full border border-[#EAE2D6] rounded-xl p-3 focus:outline-none focus:border-[#8C6D53]"
            placeholder="Contoh: Nasi Goreng"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-[#4A3423] mb-1.5">
            Deskripsi
          </label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            className="w-full border border-[#EAE2D6] rounded-xl p-3 focus:outline-none focus:border-[#8C6D53]"
            rows="2"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-[#4A3423] mb-1.5">
            Kategori
          </label>
          <select
            name="category_id"
            value={formData.category_id}
            onChange={handleChange}
            required
            className="w-full border border-[#EAE2D6] rounded-xl p-3 bg-white focus:outline-none focus:border-[#8C6D53]"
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
          <label className="block text-sm font-medium text-[#4A3423] mb-1.5">
            Bahan-bahan
          </label>
          <textarea
            name="ingredients"
            value={formData.ingredients}
            onChange={handleChange}
            required
            className="w-full border border-[#EAE2D6] rounded-xl p-3 focus:outline-none focus:border-[#8C6D53]"
            rows="4"
            placeholder="Masukkan bahan-bahan resep"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-[#4A3423] mb-1.5">
            Cara Membuat
          </label>
          <textarea
            name="instructions"
            value={formData.instructions}
            onChange={handleChange}
            required
            className="w-full border border-[#EAE2D6] rounded-xl p-3 focus:outline-none focus:border-[#8C6D53]"
            rows="4"
            placeholder="Masukkan langkah-langkah memasak"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-[#4A3423] mb-1.5">
              Waktu Memasak (menit)
            </label>
            <input
              type="number"
              name="cooking_time"
              value={formData.cooking_time}
              onChange={handleChange}
              min="1"
              className="w-full border border-[#EAE2D6] rounded-xl p-3 focus:outline-none focus:border-[#8C6D53]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#4A3423] mb-1.5">
              Jumlah Porsi
            </label>
            <input
              type="number"
              name="servings"
              value={formData.servings}
              onChange={handleChange}
              min="1"
              className="w-full border border-[#EAE2D6] rounded-xl p-3 focus:outline-none focus:border-[#8C6D53]"
            />
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={addRecipe.isPending}
            className="bg-[#5C3D28] text-white px-5 py-3 rounded-xl hover:bg-[#4A3423] disabled:opacity-50 font-medium transition"
          >
            {addRecipe.isPending ? "Menyimpan..." : "Simpan Resep"}
          </button>

          <button
            type="button"
            onClick={() => navigate("/admin/recipes")}
            className="bg-[#EFE7DC] text-[#4A3423] px-5 py-3 rounded-xl hover:bg-[#E2D5C3] font-medium transition"
          >
            Batal
          </button>
        </div>
      </form>
    </div>
  );
}