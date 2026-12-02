import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "../../utils/apiClient";
import toast from "react-hot-toast";

export default function CategoryManage() {
  const [name, setName] = useState("");
  const queryClient = useQueryClient();

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => (await apiClient.get("/categories")).data.data,
  });

  const addCat = useMutation({
    mutationFn: async (newName) => apiClient.post("/categories", { name: newName }),
    onSuccess: () => {
      setName("");
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      toast.success("Kategori ditambahkan!");
    },
  });

  const delCat = useMutation({
    mutationFn: async (id) => apiClient.delete(`/categories/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      toast.success("Kategori dihapus!");
    },
  });

  return (
    <div className="max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold text-[#4A3423] mb-6">Kelola Kategori</h2>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) addCat.mutate(name);
        }}
        className="flex gap-3 mb-6"
      >
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nama kategori baru..."
          className="flex-1 bg-white border border-[#EAE2D6] rounded-xl px-4 py-2.5 text-sm"
        />
        <button
          type="submit"
          className="bg-[#5C3D28] hover:bg-[#4A3423] text-white text-sm font-medium px-5 py-2.5 rounded-xl transition"
        >
          + Tambah
        </button>
      </form>

      <div className="bg-white border border-[#EAE2D6] rounded-2xl overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#FAF6F0] border-b border-[#EAE2D6] text-xs uppercase text-[#7D6B5D]">
            <tr>
              <th className="py-3.5 px-5">No</th>
              <th className="py-3.5 px-5">Nama Kategori</th>
              <th className="py-3.5 px-5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0E8DC]">
            {categories.map((cat, idx) => (
              <tr key={cat.id}>
                <td className="py-3 px-5">{idx + 1}</td>
                <td className="py-3 px-5 font-medium text-[#4A3423]">{cat.name}</td>
                <td className="py-3 px-5 text-right">
                  <button
                    onClick={() => delCat.mutate(cat.id)}
                    className="px-3 py-1 rounded-lg bg-[#FBEAE8] text-[#A64438] text-xs font-medium"
                  >
                    Hapus
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}