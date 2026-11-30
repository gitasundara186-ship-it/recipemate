import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../../contexts/AuthContext";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [form, setForm] = useState({
    email: "",
    password: "",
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
      const user = await login(form.email, form.password);

      toast.success("Login berhasil!");

      if (user.role === "admin") {
        navigate("/admin/dashboard");
      } else {
        navigate("/");
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Email atau password salah."
      );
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
          Welcome Back!
        </h1>

        <p className="text-[#796653] text-center mt-2 mb-8">
          Login untuk menikmati fitur RecipeMate.
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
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
              placeholder="Masukkan password"
              required
              className="w-full border border-[#E8D8C3] rounded-lg px-4 py-3 outline-none focus:border-[#8B5E3C]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#8B5E3C] hover:bg-[#6F4E37] text-white font-semibold py-3 rounded-lg transition disabled:opacity-50"
          >
            {loading ? "Loading..." : "Login"}
          </button>
        </form>

        <p className="text-center text-sm text-[#796653] mt-6">
          Belum punya akun?{" "}
          <Link to="/register" className="text-[#8B5E3C] font-semibold">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}
