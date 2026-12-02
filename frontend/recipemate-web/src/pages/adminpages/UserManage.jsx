import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "../../utils/apiClient";
import toast from "react-hot-toast";

export default function UserManage() {
  const queryClient = useQueryClient();

  const { data: users = [] } = useQuery({
    queryKey: ["users"],
    queryFn: async () => (await apiClient.get("/users")).data.data,
  });

  const delUser = useMutation({
    mutationFn: async (id) => apiClient.delete(`/users/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      toast.success("Pengguna dihapus!");
    },
  });

  return (
    <div className="max-w-5xl mx-auto">
      <h2 className="text-2xl font-bold text-[#4A3423] mb-6">Data Pengguna</h2>

      <div className="bg-white border border-[#EAE2D6] rounded-2xl overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#FAF6F0] border-b border-[#EAE2D6] text-xs uppercase text-[#7D6B5D]">
            <tr>
              <th className="py-3.5 px-5">No</th>
              <th className="py-3.5 px-5">Nama</th>
              <th className="py-3.5 px-5">Email</th>
              <th className="py-3.5 px-5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0E8DC]">
            {users.map((u, idx) => (
              <tr key={u.id}>
                <td className="py-3 px-5">{idx + 1}</td>
                <td className="py-3 px-5 font-medium text-[#4A3423]">{u.name}</td>
                <td className="py-3 px-5 text-[#7D6B5D]">{u.email}</td>
                <td className="py-3 px-5 text-right">
                  <button
                    onClick={() => delUser.mutate(u.id)}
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