import { Routes, Route } from "react-router-dom";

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

export default function App() {
  return (
    <Routes>
      {/* Halaman Autentikasi */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Halaman Pengguna */}
      <Route path="/" element={<MainLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="recipe/:id" element={<RecipeDetail />} />
        <Route path="favorites" element={<Favorites />} />
        <Route path="generate" element={<GenerateRecipe />} />
      </Route>

      {/* Halaman Admin */}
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
    </Routes>
  );
}