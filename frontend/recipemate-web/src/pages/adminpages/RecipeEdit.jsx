import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "../../utils/apiClient";
import toast from "react-hot-toast";
import useDocumentTitle from "../../hooks/useDocumentTitle";
import RichTextEditor from "../../components/RichTextEditor";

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

export default function RecipeEdit() {
  const { slug } = useParams();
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

  const [editorReady, setEditorReady] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const { data: recipe, isLoading } = useQuery({
    queryKey: ["recipe", slug],
    queryFn: async () => {
      const response = await apiClient.get(`/recipes/${slug}`);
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
      setEditorReady(false);

      setFormData({
        title: recipe.title || "",
        description: recipe.description || "",
        category_id: recipe.category_id || "",
        ingredients: recipe.ingredients || "",
        instructions: recipe.instructions || "",
        cooking_time: recipe.cooking_time || "",
        servings: recipe.servings || "",
      });

      if (recipe.image) {
        setPreviewUrl(resolveRecipeImage(recipe.image));
      }

      setEditorReady(true);
    }
  }, [recipe]);

  const updateRecipe = useMutation({
    mutationFn: async (payload) => {
      const response = await apiClient.post(
        `/recipes/${slug}`,
        payload
      );

      return response.data;
    },

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recipes"] });
      queryClient.invalidateQueries({ queryKey: ["admin-recipes"] });
      queryClient.invalidateQueries({ queryKey: ["recipe", slug] });

      toast.success("Resep berhasil diperbarui!");
      navigate("/admin/recipes");
    },

    onError: (error) => {
      console.error(error.response?.data || error);

      toast.error(
        error.response?.data?.message ||
          "Gagal memperbarui resep."
      );
    },
  });

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];

    if (file) {
      setImageFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const hasEditorText = (html) => {
    const plainText = html
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .trim();

    return plainText.length > 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (updateRecipe.isPending) return;

    if (!formData.title.trim()) {
      toast.error("Nama resep wajib diisi.");
      return;
    }

    if (!hasEditorText(formData.description)) {
      toast.error("Deskripsi resep wajib diisi.");
      return;
    }

    if (!formData.category_id) {
      toast.error("Pilih kategori resep terlebih dahulu.");
      return;
    }

    if (!hasEditorText(formData.instructions)) {
      toast.error("Cara membuat wajib diisi.");
      return;
    }

    const payload = new FormData();

    payload.append("_method", "PUT");
    payload.append("title", formData.title);
    payload.append("description", formData.description);
    payload.append("category_id", formData.category_id);
    payload.append("ingredients", formData.ingredients);
    payload.append("instructions", formData.instructions);

    if (formData.cooking_time) {
      payload.append("cooking_time", Number(formData.cooking_time));
    }

    if (formData.servings) {
      payload.append("servings", Number(formData.servings));
    }

    if (imageFile) {
      payload.append("image", imageFile);
    }

    updateRecipe.mutate(payload);
  };

  useDocumentTitle(
    recipe
      ? `Edit Resep: ${recipe.title} | Admin RecipeMate`
      : "Edit Resep | Admin RecipeMate",
    "Perbarui detail resep, bahan, dan foto masakan di RecipeMate."
  );

  if (isLoading) {
    return <p className="p-6 text-[#7D6B5D]">Memuat data resep...</p>;
  }

  if (!recipe) {
    return <p className="p-6 text-[#A64438]">Resep tidak ditemukan.</p>;
  }

  return (
    <div className="max-w-2xl mx-auto bg-white border border-[#EAE2D6] rounded-2xl p-8">
      <h1 className="text-2xl font-bold text-[#4A3423] mb-6">
        Edit Resep
      </h1>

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
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-[#4A3423] mb-1.5">
            Deskripsi
          </label>

          {editorReady && (
            <RichTextEditor
              key={`description-${recipe.id}`}
              value={formData.description}
              onChange={(value) =>
                setFormData((prev) => ({
                  ...prev,
                  description: value,
                }))
              }
            />
          )}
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
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-[#4A3423] mb-1.5">
            Cara Membuat
          </label>

          {editorReady && (
            <RichTextEditor
              key={`instructions-${recipe.id}`}
              value={formData.instructions}
              onChange={(value) =>
                setFormData((prev) => ({
                  ...prev,
                  instructions: value,
                }))
              }
            />
          )}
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
            disabled={updateRecipe.isPending}
            className="bg-[#5C3D28] text-white px-5 py-3 rounded-xl hover:bg-[#4A3423] disabled:opacity-50 font-medium transition"
          >
            {updateRecipe.isPending
              ? "Menyimpan..."
              : "Simpan Perubahan"}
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
