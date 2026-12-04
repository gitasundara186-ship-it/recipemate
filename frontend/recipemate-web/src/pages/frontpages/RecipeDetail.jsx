import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import apiClient from "../../utils/apiClient";
import useDocumentTitle from "../../hooks/useDocumentTitle";

export default function RecipeDetail() {
  const { id } = useParams();

  const {
    data: recipe,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["recipe", id],
    queryFn: async () => {
      const response = await apiClient.get(`/recipes/${id}`);
      return response.data.data;
    },
  });

<<<<<<< HEAD
  useDocumentTitle(
    recipe ? `${recipe.title} | RecipeMate` : "Memuat Resep... | RecipeMate",
    recipe?.description || "Lihat bahan lengkap dan langkah memasak praktis di RecipeMate."
  );
=======
  // Dynamic SEO
  useEffect(() => {
    if (!recipe) return;

    // Mengubah judul tab browser sesuai nama resep
    document.title = `${recipe.title} | RecipeMate`;

    // Mengambil atau membuat meta description
    let metaDescription = document.querySelector(
      'meta[name="description"]'
    );

    if (!metaDescription) {
      metaDescription = document.createElement("meta");
      metaDescription.setAttribute("name", "description");
      document.head.appendChild(metaDescription);
    }

    // Mengubah deskripsi SEO sesuai resep
    metaDescription.setAttribute(
      "content",
      recipe.description ||
        `Lihat resep ${recipe.title} di RecipeMate.`
    );

    // Mengembalikan judul tab ketika meninggalkan halaman detail
    return () => {
      document.title = "RecipeMate";
    };
  }, [recipe]);
>>>>>>> e8e4c2aecc2396933d2af3ec3afc854de78c9d6f

  const getImageUrl = (image) => {
    if (!image) return null;

    return image.startsWith("http")
      ? image
      : `http://127.0.0.1:8000/storage/${image}`;
  };

  const ingredients = (() => {
    if (!recipe) return [];

    if (Array.isArray(recipe.ingredientsList)) {
      return recipe.ingredientsList
        .map((item) => {
          const ingredient =
            item.ingredient?.name ||
            item.name ||
            item.ingredient_name;

          const quantity =
            item.pivot?.quantity || item.quantity;

          return quantity
            ? `${quantity} ${ingredient || ""}`.trim()
            : ingredient;
        })
        .filter(Boolean);
    }

    if (Array.isArray(recipe.ingredients)) {
      return recipe.ingredients;
    }

    if (typeof recipe.ingredients === "string") {
      return recipe.ingredients
        .split(/[,;\n]/)
        .map((item) => item.trim())
        .filter(Boolean);
    }

    return [];
  })();

  const instructions = (() => {
    if (!recipe?.instructions) return [];

    if (Array.isArray(recipe.instructions)) {
      return recipe.instructions;
    }

    return recipe.instructions
      .split(/\n|(?=\d+[.)]\s*)/)
      .map((item) =>
        item.replace(/^\d+[.)]\s*/, "").trim()
      )
      .filter(Boolean);
  })();

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-[#796653]">
        Loading recipe...
      </div>
    );
  }

  if (isError || !recipe) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 text-[#4B3621]">
        <p className="text-lg font-semibold">
          Recipe not found.
        </p>

        <Link
          to="/"
          className="text-sm underline text-[#96704F]"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  const imageUrl = getImageUrl(recipe.image);

  return (
    <div className="max-w-6xl mx-auto px-5 md:px-7 py-6">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm text-[#8A7058] hover:text-[#4B3621] mb-5 transition"
      >
        ← Back to Recipes
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-[38%_62%] items-stretch gap-3 md:gap-0">

        {/* LEFT COLUMN */}
        <div className="h-full flex flex-col md:pr-0">
          <div className="w-full max-w-[340px] mx-auto md:mx-0">

            {/* Recipe Image */}
            <div className="aspect-square w-full rounded-2xl bg-[#E8D8C3] flex items-center justify-center overflow-hidden">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={recipe.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-8xl">🍲</span>
              )}
            </div>

            {/* Description */}
            <div className="mt-4">
              <h2 className="text-sm font-semibold text-[#4B3621] mb-1">
                About This Recipe
              </h2>

              <p className="text-sm leading-relaxed text-[#796653]">
                {recipe.description ||
                  "A delicious recipe to try at home."}
              </p>
            </div>

            {/* Cooking Information */}
            <div className="grid grid-cols-2 gap-3 mt-4">
              <div className="bg-white/60 border border-[#E8D8C3] rounded-xl p-3">
                <p className="text-xs text-[#967F68]">
                  Cooking Time
                </p>

                <p className="text-sm font-semibold text-[#4B3621] mt-1">
                  {recipe.cooking_time || "-"}
                  {recipe.cooking_time ? " mins" : ""}
                </p>
              </div>

              <div className="bg-white/60 border border-[#E8D8C3] rounded-xl p-3">
                <p className="text-xs text-[#967F68]">
                  Servings
                </p>

                <p className="text-sm font-semibold text-[#4B3621] mt-1">
                  {recipe.servings || "-"}
                  {recipe.servings ? " people" : ""}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="h-full flex flex-col md:pl-0">

          {/* Recipe Heading */}
          <div className="mb-4">
            <span className="inline-block bg-[#E8D8C3] text-[#76583D] text-xs font-medium px-3 py-1 rounded-full mb-2">
              {recipe.category?.name || "Recipe"}
            </span>

            <h1 className="text-2xl md:text-3xl font-bold uppercase tracking-wide text-[#4B3621] leading-tight">
              {recipe.title}
            </h1>
          </div>

          {/* Ingredients */}
          <section className="bg-white/60 border border-[#E8D8C3] rounded-xl p-4 mb-3">
            <h2 className="text-base font-bold text-[#4B3621] mb-3">
              Ingredients
            </h2>

            {ingredients.length > 0 ? (
              <ul className="space-y-2">
                {ingredients.map((item, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-2 text-sm text-[#796653]"
                  >
                    <span className="text-[#A47B55]">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[#967F68]">
                No ingredients available.
              </p>
            )}
          </section>

          {/* Instructions */}
          <section className="bg-white/60 border border-[#E8D8C3] rounded-xl p-4 flex-1">
            <h2 className="text-base font-bold text-[#4B3621] mb-3">
              Instructions
            </h2>

            {instructions.length > 0 ? (
              <ol className="space-y-3">
                {instructions.map((step, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-3 text-sm text-[#796653] leading-relaxed"
                  >
                    <span className="shrink-0 w-6 h-6 rounded-full bg-[#E8D8C3] text-[#76583D] flex items-center justify-center text-xs font-semibold">
                      {index + 1}
                    </span>

                    <span className="pt-0.5">{step}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-[#967F68]">
                No instructions available.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
