import { useState } from "react";
import { Outlet } from "react-router-dom";
import Navbar from "../components/Navbar";

export default function MainLayout() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");

  return (
    <div className="min-h-screen bg-[#F5EFE6] flex flex-col">
      <Navbar />

      <main className="flex-1">
        <Outlet
          context={{
            searchTerm,
            setSearchTerm,
            selectedCategory,
            setSelectedCategory,
          }}
        />
      </main>

      <footer className="bg-[#E8D8C3] text-[#4B3621] px-6 py-8 mt-16">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">RecipeMate.</h2>
            <p className="text-sm mt-2 text-[#796653]">
              Discover recipes, create delicious moments.
            </p>
          </div>

          <p className="text-sm text-[#796653] self-end">
            © 2026 RecipeMate. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
