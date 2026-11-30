import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import apiClient from "../../utils/apiClient";
import toast from "react-hot-toast";

export default function AdminDashboard() {
  const queryClient = useQueryClient();

  const { data: recipes = [], isLoading } = useQuery({
    queryKey: ["admin-recipes"],
    queryFn: async () => {
      const response = await apiClient.get("/recipes");
      return response.data.data.data;
    },
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const response = await apiClient.get("/categories");
      return response.data.data;
    },
  });

  const deleteRecipe = useMutation({
    mutationFn: async (id) => {
      await apiClient.delete(`/recipes/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-recipes"] });
      queryClient.invalidateQueries({ queryKey: ["recipes"] });
      toast.success("Resep berhasil dihapus!");
    },
    onError: () => {
      toast.error("Gagal menghapus resep.");
    },
  });

  const handleDelete = (id) => {
    if (window.confirm("Apakah kamu yakin ingin menghapus resep ini?")) {
      deleteRecipe.mutate(id);
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-100">
      <aside className="w-64 bg-orange-700 text-white p-6">
        <h1 className="text-2xl font-bold mb-10">RecipeMate</h1>

        <nav className="space-y-4">
          <Link to="/admin/dashboard" className="block bg-orange-600 p-3 rounded-lg">
            Dashboard
          </Link>
          <Link to="/admin/recipes/create" className="block p-3 hover:bg-orange-600 rounded-lg">
            Tambah Resep
          </Link>
          <Link to="/" className="block p-3 hover:bg-orange-600 rounded-lg">
            Kembali ke Website
          </Link>
        </nav>
      </aside>

      <main className="flex-1 p-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-3xl font-bold">Dashboard Admin</h2>
            <p className="text-gray-500 mt-1">Kelola data resep RecipeMate</p>
          </div>

          <Link
            to="/admin/recipes/create"
            className="bg-orange-600 text-white px-5 py-3 rounded-lg hover:bg-orange-700"
          >
            + Tambah Resep
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white p-6 rounded-xl shadow">
            <p className="text-gray-500">Total Resep</p>
            <h3 className="text-3xl font-bold mt-2">
              {recipes.length}
            </h3>
          </div>

          <div className="bg-white p-6 rounded-xl shadow">
            <p className="text-gray-500">Total Kategori</p>
            <h3 className="text-3xl font-bold mt-2">
              {categories.length}
            </h3>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="text-xl font-bold mb-5">Daftar Resep</h3>

          {isLoading ? (
            <p>Memuat data resep...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b bg-gray-50">
                    <th className="p-3">No.</th>
                    <th className="p-3">Nama Resep</th>
                    <th className="p-3">Kategori</th>
                    <th className="p-3">Waktu Memasak</th>
                    <th className="p-3">Aksi</th>
                  </tr>
                </thead>

                <tbody>
                  {recipes.map((recipe, index) => (
                    <tr key={recipe.id} className="border-b">
                      <td className="p-3">{index + 1}</td>
                      <td className="p-3 font-medium">{recipe.title}</td>
                      <td className="p-3">
                        {recipe.category?.name || "-"}
                      </td>
                      <td className="p-3">
                        {recipe.cooking_time
                          ? `${recipe.cooking_time} menit`
                          : "-"}
                      </td>
                      <td className="p-3">
                        <div className="flex gap-2">
                          <Link
                            to={`/admin/recipes/edit/${recipe.id}`}
                            className="bg-blue-600 text-white px-3 py-1 rounded"
                          >
                            Edit
                          </Link>

                          <button
                            onClick={() => handleDelete(recipe.id)}
                            disabled={deleteRecipe.isPending}
                            className="bg-red-600 text-white px-3 py-1 rounded"
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {recipes.length === 0 && (
                <p className="text-center text-gray-500 py-6">
                  Belum ada resep.
                </p>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
