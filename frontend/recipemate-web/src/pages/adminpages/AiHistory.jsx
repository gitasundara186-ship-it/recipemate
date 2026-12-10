import { useEffect, useState } from "react";
import apiClient from "../../utils/apiClient";
import useDocumentTitle from "../../hooks/useDocumentTitle";

// Mengolah prompt untuk menghitung bahan yang sering disebutkan.
function extractIngredients(prompt) {
  if (!prompt) return [];

  return prompt
    .toLowerCase()
    .replace(/[.!?]/g, "")
    .replace(/^(aku punya|saya punya|saya memiliki|aku memiliki|di dapur ada|di kulkas ada|tersedia)\s+/i, "")
    .split(/,|\bdan\b|\bserta\b/)
    .map((item) => item.trim())
    .filter((item) => item.length > 2);
}

function formatDate(date) {
  if (!date) return "-";

  return new Date(date).toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function AiHistory() {
  useDocumentTitle(
    "Riwayat AI | Admin RecipeMate",
    "Log dan riwayat percakapan asisten memasak AI di RecipeMate."
  );

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchAiHistory();
  }, []);

  const fetchAiHistory = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await apiClient.get("/ai-histories");

      setLogs(response.data.data || []);
    } catch (err) {
      console.error("Gagal mengambil riwayat AI:", err);

      setError(
        err.response?.data?.message ||
        "Gagal mengambil data riwayat AI."
      );
    } finally {
      setLoading(false);
    }
  };

  const totalLogs = logs.length;

  const acceptedLogs = logs.filter(
    (log) => log.status_validasi === "accepted"
  ).length;

  const rejectedLogs = logs.filter(
    (log) => log.status_validasi === "rejected"
  ).length;

  // Menghitung frekuensi bahan berdasarkan prompt pengguna.
  const ingredientCounts = {};

  logs.forEach((log) => {
    extractIngredients(log.prompt_bahan).forEach((ingredient) => {
      ingredientCounts[ingredient] =
        (ingredientCounts[ingredient] || 0) + 1;
    });
  });

  const popularIngredients = Object.entries(ingredientCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-[#4A3423] mb-2">
            Riwayat AI
          </h2>

          <p className="text-sm text-[#7D6B5D]">
            Log penggunaan fitur Generate Resep AI (Groq LLM).
          </p>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 mb-6 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-[#EAE2D6] rounded-2xl p-8 text-center text-sm text-[#7D6B5D]">
          Memuat riwayat interaksi AI...
        </div>
      ) : (
        <>
          {/* Statistik penggunaan AI */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div className="bg-white border border-[#EAE2D6] rounded-2xl p-5">
              <p className="text-sm text-[#7D6B5D]">
                Total Interaksi
              </p>
              <p className="text-3xl font-bold text-[#4A3423] mt-2">
                {totalLogs}
              </p>
            </div>

            <div className="bg-white border border-[#EAE2D6] rounded-2xl p-5">
              <p className="text-sm text-[#7D6B5D]">
                Input Diterima
              </p>
              <p className="text-3xl font-bold text-green-600 mt-2">
                {acceptedLogs}
              </p>
            </div>

            <div className="bg-white border border-[#EAE2D6] rounded-2xl p-5">
              <p className="text-sm text-[#7D6B5D]">
                Input Ditolak
              </p>
              <p className="text-3xl font-bold text-red-500 mt-2">
                {rejectedLogs}
              </p>
            </div>
          </div>

          {/* Bahan yang sering dicari */}
          <div className="bg-white border border-[#EAE2D6] rounded-2xl p-6 mb-6">
            <h3 className="text-lg font-bold text-[#4A3423] mb-4">
              Bahan Makanan Paling Sering Dicari
            </h3>

            {popularIngredients.length === 0 ? (
              <p className="text-sm text-[#7D6B5D]">
                Belum ada data bahan makanan.
              </p>
            ) : (
              <div className="space-y-3">
                {popularIngredients.map(([ingredient, count]) => (
                  <div
                    key={ingredient}
                    className="flex items-center justify-between gap-3"
                  >
                    <span className="text-sm text-[#4A3423] capitalize">
                      {ingredient}
                    </span>

                    <span className="text-sm font-semibold text-[#6B8E5E]">
                      {count} kali
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Tabel riwayat interaksi */}
          <div className="bg-white border border-[#EAE2D6] rounded-2xl p-6">
            <h3 className="text-lg font-bold text-[#4A3423] mb-4">
              Detail Riwayat Interaksi
            </h3>

            {logs.length === 0 ? (
              <p className="text-sm text-[#7D6B5D] text-center py-8">
                Belum ada riwayat interaksi AI.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-[#EAE2D6] text-[#7D6B5D]">
                      <th className="py-3 pr-4">Pengguna</th>
                      <th className="py-3 pr-4">Prompt Bahan</th>
                      <th className="py-3 pr-4">Validasi</th>
                      <th className="py-3 pr-4">Waktu</th>
                    </tr>
                  </thead>

                  <tbody>
                    {logs.map((log) => (
                      <tr
                        key={log.id}
                        className="border-b border-[#F0EBE4] align-top"
                      >
                        <td className="py-4 pr-4 text-[#4A3423]">
                          {log.user?.name || "Tamu"}
                        </td>

                        <td className="py-4 pr-4 text-[#4A3423] min-w-48">
                          {log.prompt_bahan}
                        </td>

                        <td className="py-4 pr-4">
                          <span
                            className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                              log.status_validasi === "accepted"
                                ? "bg-green-100 text-green-700"
                                : "bg-red-100 text-red-700"
                            }`}
                          >
                            {log.status_validasi === "accepted"
                              ? "Diterima"
                              : "Ditolak"}
                          </span>
                        </td>

                        <td className="py-4 pr-4 text-[#7D6B5D] whitespace-nowrap">
                          {formatDate(log.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
