import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import DOMPurify from "dompurify";
import apiClient from "../../utils/apiClient";
import useDocumentTitle from "../../hooks/useDocumentTitle";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

// Memisahkan instruksi menjadi beberapa langkah
function parseInstructions(instructions) {
  if (!instructions) return [];

  // Jika instruksi sudah berbentuk array
  if (Array.isArray(instructions)) {
    return instructions
      .map((step) => String(step).trim())
      .filter(Boolean);
  }

  // Membersihkan HTML
  const temp = document.createElement("div");
  temp.innerHTML = DOMPurify.sanitize(String(instructions));

  // Jika sudah berbentuk HTML list
  const htmlList = temp.querySelectorAll("ol, ul");

  if (htmlList.length > 0) {
    return Array.from(htmlList[0].querySelectorAll(":scope > li"))
      .map((li) => li.textContent.trim())
      .filter(Boolean);
  }

  const text = (temp.textContent || temp.innerText || "").trim();

  if (!text) return [];

  // Memisahkan berdasarkan nomor: 1. 2. 3. atau 1) 2) 3)
  const regex = /(?:^|\s)(\d+)[.)]\s+/g;
  const matches = [...text.matchAll(regex)];

  if (
    matches.length > 0 &&
    text.slice(0, matches[0].index).trim() === ""
  ) {
    return matches
      .map((match, index) => {
        const start = match.index + match[0].length;

        const end =
          index + 1 < matches.length
            ? matches[index + 1].index
            : text.length;

        return text.slice(start, end).trim();
      })
      .filter(Boolean);
  }

  // Jika tidak memiliki nomor, pisahkan berdasarkan baris
  return text
    .split(/\r?\n/)
    .map((step) => step.trim())
    .filter(Boolean);
}

export default function RecipeDetail() {
  const { slug } = useParams();

  const {
    data: recipe,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["recipe", slug],
    queryFn: async () => {
      const response = await apiClient.get(`/recipes/${slug}`);
      return response.data.data;
    },
  });

  const cleanDescription = recipe?.description
    ? DOMPurify.sanitize(recipe.description.replace(/&nbsp;/g, " "))
    : "";

  const instructionSteps = parseInstructions(
    recipe?.instructions
  );

  useDocumentTitle(
    recipe
      ? `${recipe.title} | RecipeMate`
      : "Memuat Resep... | RecipeMate",
    recipe?.description
      ? recipe.description.replace(/<[^>]*>/g, "").slice(0, 160)
      : "Lihat bahan lengkap dan langkah memasak praktis di RecipeMate."
  );

  // Dynamic SEO
  useEffect(() => {
    if (!recipe) return;

    document.title = `${recipe.title} | RecipeMate`;

    let metaDescription = document.querySelector(
      'meta[name="description"]'
    );

    if (!metaDescription) {
      metaDescription = document.createElement("meta");
      metaDescription.setAttribute("name", "description");
      document.head.appendChild(metaDescription);
    }

    metaDescription.setAttribute(
      "content",
      recipe.description
        ? recipe.description.replace(/<[^>]*>/g, "").slice(0, 160)
        : `Lihat resep ${recipe.title} di RecipeMate.`
    );

    return () => {
      document.title = "RecipeMate";
    };
  }, [recipe]);

  const getImageUrl = (image) => {
    if (!image) return null;

    if (image.startsWith("http")) {
      return image;
    }

    const cleanPath = image.replace(/^\/+/, "");

    if (cleanPath.startsWith("images/") || cleanPath.startsWith("storage/")) {
      return `${API_BASE_URL}/${cleanPath}`;
    }

    return `${API_BASE_URL}/storage/${cleanPath}`;
  };

  // Mengolah daftar bahan
  const ingredients = (() => {
    if (!recipe) return [];

    if (Array.isArray(recipe.ingredientsList) && recipe.ingredientsList.length > 0) {
      return recipe.ingredientsList
        .map((item) => {
          const ingredient =
            item.ingredient?.name ||
            item.name ||
            item.ingredient_name;

          const quantity =
            item.pivot?.quantity || item.quantity;

          const unit =
            item.pivot?.unit || item.unit;

          return [quantity, unit, ingredient]
            .filter(Boolean)
            .join(" ")
            .trim();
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

  const richTextClass =
    "text-sm leading-relaxed text-[#796653] " +
    "[&_p]:mb-2 [&_p:last-child]:mb-0 " +
    "[&_strong]:font-bold [&_em]:italic " +
    "[&_u]:underline [&_s]:line-through " +
    "[&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6 " +
    "[&_li]:mb-1 [&_a]:text-[#96704F] [&_a]:underline";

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

              {cleanDescription ? (
                <div
                  className={richTextClass}
                  dangerouslySetInnerHTML={{
                    __html: cleanDescription,
                  }}
                />
              ) : (
                <p className="text-sm leading-relaxed text-[#796653]">
                  A delicious recipe to try at home.
                </p>
              )}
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
            <h2 className="text-base font-bold text-[#4B3621] mb-4">
              Instructions
            </h2>

            {instructionSteps.length > 0 ? (
              <ol className="space-y-3">
                {instructionSteps.map((step, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-3"
                  >
                    <span className="flex-shrink-0 w-8 h-8 rounded-full bg-[#E8D8C3] text-[#76583D] flex items-center justify-center text-sm font-medium">
                      {index + 1}
                    </span>

                    <p className="text-sm leading-relaxed text-[#796653] pt-1">
                      {step}
                    </p>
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
