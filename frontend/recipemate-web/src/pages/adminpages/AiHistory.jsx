import useDocumentTitle from "../../hooks/useDocumentTitle";

export default function AiHistory() {
  useDocumentTitle(
  "Riwayat AI | Admin RecipeMate",
  "Log dan riwayat percakapan asisten memasak AI di RecipeMate."
  );
  return (
    <div className="max-w-5xl mx-auto">
      <h2 className="text-2xl font-bold text-[#4A3423] mb-2">Riwayat AI</h2>
      <p className="text-sm text-[#7D6B5D] mb-6">
        Log penggunaan fitur Generate Resep AI (Groq LLM).
      </p>

      <div className="bg-white border border-[#EAE2D6] rounded-2xl p-8 text-center text-sm text-[#7D6B5D]">
        Fitur AI Generate Recipe aktif menggunakan model <strong>openai/gpt-oss-20b</strong>.
      </div>
    </div>
  );
}