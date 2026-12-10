import { useState } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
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
    instructions: "",
    cooking_time: "",
    servings: "",
  });

  const [recipeIdea, setRecipeIdea] = useState("");
  const [recipeIngredients, setRecipeIngredients] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  // Mengambil daftar kategori.
  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const response = await apiClient.get("/categories");
      return response.data.data;
    },
    staleTime: 5 * 60 * 1000,
  });

  // Mengambil master bahan makanan.
  const { data: masterIngredients = [] } = useQuery({
    queryKey: ["ingredients"],
    queryFn: async () => {
      const response = await apiClient.get("/ingredients");
      return response.data.data;
    },
    staleTime: 5 * 60 * 1000,
  });

  // Generate draft menggunakan AI khusus Admin.
  const generateDraft = useMutation({
    mutationFn: async () => {
      const response = await apiClient.post(
        "/admin/generate-recipe-draft",
        {
          idea: recipeIdea.trim(),
        }
      );

      return response.data;
    },

    onSuccess: (response) => {
      console.log("Respons Generate Draft:", response);

      // Respons sudah berupa JSON dari Laravel.
      const draft = response?.data;

      if (!response?.success || !draft) {
        console.error("Draft tidak ditemukan:", response);

        toast.error(
          response?.message ||
            "Data draft dari AI tidak ditemukan."
        );
        return;
      }

      setFormData({
        title: draft.title || "",
        description: draft.description || "",
        category_id: String(draft.category_id || ""),
        instructions: draft.instructions || "",
        cooking_time: draft.cooking_time || "",
        servings: draft.servings || "",
      });

      setRecipeIngredients(
        (draft.ingredients || []).map((item) => ({
          ingredient_id: String(item.ingredient_id),
          name: item.name || "",
          quantity: String(item.quantity || ""),
          unit: item.unit || "",
        }))
      );

      toast.success("Draft resep berhasil dibuat!");
    },

    onError: (error) => {
      console.error(
        "Generate Draft Error:",
        error.response?.data || error
      );

      toast.error(
        error.response?.data?.message ||
          "Gagal membuat draft resep. Periksa koneksi dan konfigurasi AI."
      );
    },
  });

  // Menyimpan resep.
  const addRecipe = useMutation({
    mutationFn: async (payload) => {
      const response = await apiClient.post("/recipes", payload);

      return response.data;
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["recipes"],
      });

      toast.success("Resep berhasil ditambahkan!");
      navigate("/admin/recipes");
    },

    onError: (error) => {
      console.error(
        "Add Recipe Error:",
        error.response?.data || error
      );

      toast.error(
        error.response?.data?.message ||
          "Gagal menambahkan resep."
      );
    },
  });

  // Mengubah data formulir.
  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  // Mengubah data bahan.
  const handleIngredientChange = (index, field, value) => {
    setRecipeIngredients((prev) =>
      prev.map((item, i) =>
        i === index
          ? {
              ...item,
              [field]: value,
              ...(field === "ingredient_id"
                ? {
                    name:
                      masterIngredients.find(
                        (ingredient) =>
                          String(ingredient.id) === value
                      )?.name || "",
                  }
                : {}),
            }
          : item
      )
    );
  };

  // Menambahkan baris bahan baru.
  const addIngredientRow = () => {
    setRecipeIngredients((prev) => [
      ...prev,
      {
        ingredient_id: "",
        name: "",
        quantity: "",
        unit: "",
      },
    ]);
  };

  // Menghapus bahan.
  const removeIngredientRow = (index) => {
    setRecipeIngredients((prev) =>
      prev.filter((_, i) => i !== index)
    );
  };

  // Upload foto.
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];

    if (file) {
      setImageFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  // Generate draft.
  const handleGenerateDraft = () => {
    if (generateDraft.isPending) return;

    if (!recipeIdea.trim()) {
      toast.error(
        "Masukkan ide atau nama masakan terlebih dahulu."
      );
      return;
    }

    if (
      masterIngredients.length === 0 ||
      categories.length === 0
    ) {
      toast.error(
        "Data kategori atau master bahan belum tersedia."
      );
      return;
    }

    generateDraft.mutate();
  };

  // Simpan resep.
  const handleSubmit = (e) => {
    e.preventDefault();

    if (addRecipe.isPending) return;

    if (!formData.title.trim()) {
      toast.error("Nama resep wajib diisi.");
      return;
    }

    if (!formData.category_id) {
      toast.error("Pilih kategori resep terlebih dahulu.");
      return;
    }

    if (recipeIngredients.length === 0) {
      toast.error("Tambahkan minimal satu bahan resep.");
      return;
    }

    const incompleteIngredient = recipeIngredients.some(
      (item) =>
        !item.ingredient_id ||
        !item.quantity.trim() ||
        !item.unit.trim()
    );

    if (incompleteIngredient) {
      toast.error(
        "Lengkapi nama bahan, jumlah, dan satuannya."
      );
      return;
    }

    const payload = new FormData();

    payload.append("title", formData.title);
    payload.append("description", formData.description);
    payload.append("category_id", formData.category_id);

    // Format teks untuk kompatibilitas data lama.
    const ingredientText = recipeIngredients
      .map(
        (item) =>
          `${item.quantity} ${item.unit} ${item.name}`.trim()
      )
      .join("\n");

    payload.append("ingredients", ingredientText);

    // Data relasi bahan untuk tabel recipe_ingredients.
    payload.append(
      "ingredient_items",
      JSON.stringify(
        recipeIngredients.map((item) => ({
          ingredient_id: Number(item.ingredient_id),
          quantity: item.quantity,
          unit: item.unit,
        }))
      )
    );

    payload.append("instructions", formData.instructions);

    if (formData.cooking_time) {
      payload.append(
        "cooking_time",
        Number(formData.cooking_time)
      );
    }

    if (formData.servings) {
      payload.append(
        "servings",
        Number(formData.servings)
      );
    }

    if (imageFile) {
      payload.append("image", imageFile);
    }

    addRecipe.mutate(payload);
  };

  const inputClass =
    "w-full border border-[#EAE2D6] rounded-xl p-3 focus:outline-none focus:border-[#8C6D53]";

  return (
    <div className="max-w-3xl mx-auto bg-white border border-[#EAE2D6] rounded-2xl p-8">
      <h1 className="text-2xl font-bold text-[#4A3423] mb-2">
        Tambah Resep
      </h1>

      <p className="text-sm text-gray-500 mb-6">
        Tambahkan resep secara manual atau gunakan bantuan AI.
      </p>

      {/* AI Recipe Generator */}
      <div className="bg-[#FDF8F1] border border-[#E8D8C3] rounded-2xl p-5 mb-7">
        <h2 className="font-semibold text-[#4A3423] mb-2">
          <span className="mr-2">✨</span>
          Generate Draft dengan AI
        </h2>

        <p className="text-sm text-gray-600 mb-3">
          Masukkan nama atau ide masakan. RecipeMate AI
          akan membantu membuat draft resep secara otomatis.
        </p>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={recipeIdea}
            onChange={(e) => setRecipeIdea(e.target.value)}
            placeholder="Contoh: Soto Ayam Lamongan"
            className={inputClass + " bg-white"}
          />

          <button
            type="button"
            onClick={handleGenerateDraft}
            disabled={generateDraft.isPending}
            className="bg-[#8C6D53] text-white px-5 py-3 rounded-xl hover:bg-[#6F4E37] disabled:opacity-50 font-medium transition whitespace-nowrap"
          >
            {generateDraft.isPending
              ? "Membuat Draft..."
              : "✨ Generate Draft"}
          </button>
        </div>

        <p className="text-xs text-gray-500 mt-3">
          Draft dapat diperiksa dan diedit sebelum disimpan.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Foto */}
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

        {/* Nama resep */}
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
            className={inputClass}
            placeholder="Contoh: Nasi Goreng"
          />
        </div>

        {/* Deskripsi */}
        <div>
          <label className="block text-sm font-medium text-[#4A3423] mb-1.5">
            Deskripsi
          </label>

          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            className={inputClass}
            rows="3"
            placeholder="Deskripsi singkat resep..."
          />
        </div>

        {/* Kategori */}
        <div>
          <label className="block text-sm font-medium text-[#4A3423] mb-1.5">
            Kategori
          </label>

          <select
            name="category_id"
            value={formData.category_id}
            onChange={handleChange}
            required
            className={inputClass + " bg-white"}
          >
            <option value="">Pilih Kategori</option>

            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        {/* Bahan */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium text-[#4A3423]">
              Bahan-bahan
            </label>

            <button
              type="button"
              onClick={addIngredientRow}
              className="text-sm font-medium text-[#8C6D53] hover:text-[#4A3423]"
            >
              + Tambah Bahan
            </button>
          </div>

          {recipeIngredients.length === 0 && (
            <div className="border border-dashed border-[#D9C8B5] rounded-xl p-5 text-center text-sm text-gray-500">
              Belum ada bahan. Generate draft dengan AI
              atau tambahkan bahan secara manual.
            </div>
          )}

          <div className="space-y-3">
            {recipeIngredients.map((item, index) => (
              <div
                key={index}
                className="border border-[#EAE2D6] rounded-xl p-3 bg-[#FDFBF7]"
              >
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-[#4A3423]">
                    Bahan {index + 1}
                  </span>

                  <button
                    type="button"
                    onClick={() => removeIngredientRow(index)}
                    className="text-xs text-red-500 hover:text-red-700"
                  >
                    Hapus
                  </button>
                </div>

                <select
                  value={item.ingredient_id}
                  onChange={(e) =>
                    handleIngredientChange(
                      index,
                      "ingredient_id",
                      e.target.value
                    )
                  }
                  required
                  className={inputClass + " bg-white mb-2"}
                >
                  <option value="">Pilih Bahan</option>

                  {masterIngredients.map((ingredient) => (
                    <option
                      key={ingredient.id}
                      value={ingredient.id}
                    >
                      {ingredient.name}
                    </option>
                  ))}
                </select>

                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={item.quantity}
                    onChange={(e) =>
                      handleIngredientChange(
                        index,
                        "quantity",
                        e.target.value
                      )
                    }
                    required
                    placeholder="Jumlah (contoh: 250)"
                    className={inputClass}
                  />

                  <input
                    type="text"
                    value={item.unit}
                    onChange={(e) =>
                      handleIngredientChange(
                        index,
                        "unit",
                        e.target.value
                      )
                    }
                    required
                    placeholder="Satuan (gram)"
                    className={inputClass}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Instruksi */}
        <div>
          <label className="block text-sm font-medium text-[#4A3423] mb-1.5">
            Cara Membuat
          </label>

          <textarea
            name="instructions"
            value={formData.instructions}
            onChange={handleChange}
            required
            className={inputClass}
            rows="5"
            placeholder="Masukkan langkah-langkah memasak..."
          />
        </div>

        {/* Waktu dan porsi */}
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
              className={inputClass}
              placeholder="30"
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
              className={inputClass}
              placeholder="2"
            />
          </div>
        </div>

        {/* Tombol */}
        <div className="flex flex-wrap gap-3 pt-3">
          <button
            type="submit"
            disabled={addRecipe.isPending}
            className="bg-[#5C3D28] text-white px-5 py-3 rounded-xl hover:bg-[#4A3423] disabled:opacity-50 font-medium transition"
          >
            {addRecipe.isPending
              ? "Menyimpan..."
              : "Simpan Resep"}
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
