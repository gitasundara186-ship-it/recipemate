import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import apiClient from "../../utils/apiClient";
import useDocumentTitle from "../../hooks/useDocumentTitle";

export default function UserManage() {
  useDocumentTitle(
  "Kelola Pengguna | Admin RecipeMate",
  "Daftar dan pengelolaan akun pengguna terdaftar di RecipeMate."
  );
  const [users, setUsers] = useState([]);

  const fetchUsers = async () => {
    try {
      const res = await apiClient.get("/users");
      setUsers(res.data?.data ?? res.data ?? []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("Yakin ingin menghapus pengguna ini?")) return;
    try {
      await apiClient.delete(`/users/${id}`);
      toast.success("Pengguna berhasil dihapus.");
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || "Gagal menghapus pengguna.");
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      <h1 className="text-3xl font-bold text-[#4A3520] mb-6">Data Pengguna</h1>

      <div className="bg-white border border-[#E6DDD0] rounded-2xl overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E6DDD0] text-xs font-semibold text-[#8C6D53] uppercase">
              <th className="py-4 px-6 w-20">NO</th>
              <th className="py-4 px-6">NAMA</th>
              <th className="py-4 px-6">EMAIL</th>
              <th className="py-4 px-6 text-right">AKSI</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3ECE1] text-sm text-[#4A3520]">
            {users.map((user, idx) => (
              <tr key={user.id}>
                <td className="py-4 px-6">{idx + 1}</td>
                <td className="py-4 px-6 font-medium">{user.name}</td>
                <td className="py-4 px-6 text-[#7D6B5D]">{user.email}</td>
                <td className="py-4 px-6 text-right">
                  <button
                    type="button"
                    onClick={() => handleDelete(user.id)}
                    className="px-4 py-1.5 rounded-lg bg-[#FDF2F2] text-[#C65D57] hover:bg-[#C65D57] hover:text-white text-xs font-semibold transition"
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