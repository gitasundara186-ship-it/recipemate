import { Routes, Route } from "react-router-dom";

import MainLayout from "./layouts/MainLayout";
import Dashboard from "./pages/frontpages/Dashboard";
import RecipeDetail from "./pages/frontpages/RecipeDetail";
import Favorites from "./pages/frontpages/Favorites";
import GenerateRecipe from "./pages/frontpages/GenerateRecipe";

import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";

import AdminDashboard from "./pages/adminpages/AdminDashboard";
import RecipeForm from "./pages/adminpages/RecipeForm";
import RecipeEdit from "./pages/adminpages/RecipeEdit";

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
      <Route path="/admin/dashboard" element={<AdminDashboard />} />
      <Route path="/admin/recipes/create" element={<RecipeForm />} />
      <Route path="/admin/recipes/edit/:id" element={<RecipeEdit />} />
    </Routes>
  );
}
