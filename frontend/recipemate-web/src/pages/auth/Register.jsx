import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import apiClient from "../../utils/apiClient";

export default function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    password_confirmation: "",
  });

  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await apiClient.post("/register", form);

      toast.success("Registrasi berhasil! Silakan login.");
      navigate("/login");
    } catch (error) {
      const errors = error.response?.data?.errors;

      if (errors) {
        toast.error(Object.values(errors).flat()[0]);
      } else {
        toast.error(
          error.response?.data?.message || "Registrasi gagal."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5EFE6] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8">
        <Link to="/" className="block text-center text-3xl font-bold text-[#4B3621]">
          RecipeMate<span className="text-[#A07856]">.</span>
        </Link>

        <h1 className="text-2xl font-bold text-[#4B3621] text-center mt-8">
          Create Account
        </h1>

        <p className="text-[#796653] text-center mt-2 mb-8">
          Bergabung dan temukan inspirasi resep favoritmu.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#4B3621] mb-2">
              Nama Lengkap
            </label>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Masukkan nama"
              required
              className="w-full border border-[#E8D8C3] rounded-lg px-4 py-3 outline-none focus:border-[#8B5E3C]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#4B3621] mb-2">
              Email
            </label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="Masukkan email"
              required
              className="w-full border border-[#E8D8C3] rounded-lg px-4 py-3 outline-none focus:border-[#8B5E3C]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#4B3621] mb-2">
              Password
            </label>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Minimal 8 karakter"
              minLength={8}
              required
              className="w-full border border-[#E8D8C3] rounded-lg px-4 py-3 outline-none focus:border-[#8B5E3C]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#4B3621] mb-2">
              Konfirmasi Password
            </label>
            <input
              type="password"
              name="password_confirmation"
              value={form.password_confirmation}
              onChange={handleChange}
              placeholder="Ulangi password"
              minLength={8}
              required
              className="w-full border border-[#E8D8C3] rounded-lg px-4 py-3 outline-none focus:border-[#8B5E3C]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#8B5E3C] hover:bg-[#6F4E37] text-white font-semibold py-3 rounded-lg transition disabled:opacity-50"
          >
            {loading ? "Loading..." : "Register"}
          </button>
        </form>

        <p className="text-center text-sm text-[#796653] mt-6">
          Sudah punya akun?{" "}
          <Link to="/login" className="text-[#8B5E3C] font-semibold">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}
