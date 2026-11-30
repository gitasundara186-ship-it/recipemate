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

    <footer className="bg-[#E8D8C3] text-[#4B3621] px-6 py-4 mt-8">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-2">
            <div className="text-center sm:text-left">
            <h2 className="text-lg font-bold">RecipeMate.</h2>
            <p className="text-xs mt-1 text-[#796653]">
                Discover recipes, create delicious moments.
            </p>
            </div>

            <p className="text-xs text-[#796653]">
            © 2026 RecipeMate. All rights reserved.
            </p>
        </div>
    </footer>
    </div>
  );
}
