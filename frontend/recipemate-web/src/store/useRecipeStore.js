import { create } from "zustand";

const useRecipeStore = create((set) => ({
  // State
  searchTerm: "",
  selectedCategory: "",

  // Actions
  setSearchTerm: (term) => set({ searchTerm: term }),
  setSelectedCategory: (category) => set({ selectedCategory: category }),
  resetFilters: () => set({ searchTerm: "", selectedCategory: "" }),
}));

export default useRecipeStore;