import { Routes, Route, Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./contexts/AuthContext";

import MainLayout from "./layouts/MainLayout";
import Dashboard from "./pages/frontpages/Dashboard";
import RecipeDetail from "./pages/frontpages/RecipeDetail";
import Favorites from "./pages/frontpages/Favorites";
import GenerateRecipe from "./pages/frontpages/GenerateRecipe";

import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";

import AdminLayout from "./components/AdminLayout";
import AdminDashboard from "./pages/adminpages/AdminDashboard";
import RecipeList from "./pages/adminpages/RecipeList";
import RecipeForm from "./pages/adminpages/RecipeForm";
import RecipeEdit from "./pages/adminpages/RecipeEdit";
import CategoryManage from "./pages/adminpages/CategoryManage";
import IngredientManage from "./pages/adminpages/Ingredients";
import UserManage from "./pages/adminpages/UserManage";
import AiHistory from "./pages/adminpages/AiHistory";

// Hanya pengguna yang sudah login
function RequireAuth() {
  const { isAuthenticated } = useAuth();

  return isAuthenticated
    ? <Outlet />
    : <Navigate to="/login" replace />;
}

// Hanya admin yang sudah login
function RequireAdmin() {
  const { isAuthenticated, isAdmin } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export default function App() {
  return (
    <Routes>
      {/* Halaman autentikasi */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Halaman publik */}
      <Route path="/" element={<MainLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="recipe/:id" element={<RecipeDetail />} />
        <Route path="generate" element={<GenerateRecipe />} />

        {/* Favorit hanya untuk pengguna yang login */}
        <Route element={<RequireAuth />}>
          <Route path="favorites" element={<Favorites />} />
        </Route>
      </Route>

      {/* Halaman admin hanya untuk admin */}
      <Route element={<RequireAdmin />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="recipes" element={<RecipeList />} />
          <Route path="recipes/create" element={<RecipeForm />} />
          <Route path="recipes/edit/:id" element={<RecipeEdit />} />
          <Route path="categories" element={<CategoryManage />} />
          <Route path="ingredients" element={<IngredientManage />} />
          <Route path="users" element={<UserManage />} />
          <Route path="riwayat-ai" element={<AiHistory />} />
        </Route>
      </Route>
    </Routes>
  );
}