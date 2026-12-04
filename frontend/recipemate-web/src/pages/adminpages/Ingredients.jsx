import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import apiClient from "../../utils/apiClient";
import useDocumentTitle from "../../hooks/useDocumentTitle";

export default function Ingredients() {
  useDocumentTitle(
  "Kelola Bahan | Admin RecipeMate",
  "Daftar master bahan makanan untuk resep di RecipeMate."
  );
  const [ingredients, setIngredients] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchIngredients = async () => {
    try {
      const res = await apiClient.get("/ingredients");
      setIngredients(res.data?.data ?? res.data ?? []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchIngredients();
  }, []);

  const filteredIngredients = ingredients.filter((item) =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    try {
      await apiClient.post("/ingredients", { name: name.trim() });
      toast.success("Bahan berhasil ditambahkan!");
      setName("");
      setIsModalOpen(false);
      fetchIngredients();
    } catch (err) {
      toast.error(err.response?.data?.message || "Gagal menambah bahan.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Yakin ingin menghapus bahan ini?")) return;
    try {
      await apiClient.delete(`/ingredients/${id}`);
      toast.success("Bahan berhasil dihapus.");
      fetchIngredients();
    } catch (err) {
      toast.error(err.response?.data?.message || "Gagal menghapus bahan.");
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-[#4A3520]">Kelola Bahan</h1>
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="bg-[#6B4E31] hover:bg-[#4A3520] text-white text-sm font-medium px-6 py-3 rounded-2xl transition"
        >
          + Tambah Bahan
        </button>
      </div>

      {/* Kolom Pencarian */}
      <div className="mb-6">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Cari bahan makanan..."
          className="w-full bg-white border border-[#E6DDD0] rounded-2xl px-5 py-3 text-sm text-[#4A3520] outline-none focus:border-[#6B4E31]"
        />
      </div>

      {/* Tabel Bahan */}
      <div className="bg-white border border-[#E6DDD0] rounded-2xl overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E6DDD0] text-xs font-semibold text-[#8C6D53] uppercase">
              <th className="py-4 px-6 w-20">NO</th>
              <th className="py-4 px-6">NAMA BAHAN</th>
              <th className="py-4 px-6 text-right">AKSI</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3ECE1] text-sm text-[#4A3520]">
            {filteredIngredients.length === 0 ? (
              <tr>
                <td colSpan="3" className="py-8 text-center text-[#8C6D53]">
                  Bahan makanan tidak ditemukan.
                </td>
              </tr>
            ) : (
              filteredIngredients.map((item, idx) => (
                <tr key={item.id}>
                  <td className="py-4 px-6">{idx + 1}</td>
                  <td className="py-4 px-6 font-medium">{item.name}</td>
                  <td className="py-4 px-6 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="px-4 py-1.5 rounded-lg bg-[#FDF2F2] text-[#C65D57] hover:bg-[#C65D57] hover:text-white text-xs font-semibold transition"
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Tambah Bahan */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="bg-[#FAF6F0] border border-[#E6DDD0] rounded-3xl w-full max-w-md p-6 shadow-xl">
            <h2 className="text-xl font-bold text-[#4A3520] mb-4">
              Tambah Bahan Baru
            </h2>
            <form onSubmit={handleAdd}>
              <label className="block text-xs font-semibold text-[#8C6D53] uppercase mb-2">
                Nama Bahan Makanan
              </label>
              <input
                type="text"
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Bawang Bombay..."
                className="w-full bg-white border border-[#E6DDD0] rounded-2xl px-4 py-3 text-sm text-[#4A3520] outline-none focus:border-[#6B4E31] mb-6"
              />
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setName("");
                  }}
                  className="px-5 py-2.5 rounded-xl border border-[#E6DDD0] text-sm font-medium text-[#7D6B5D] hover:bg-white transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 rounded-xl bg-[#6B4E31] hover:bg-[#4A3520] text-white text-sm font-medium transition disabled:opacity-50"
                >
                  {loading ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}