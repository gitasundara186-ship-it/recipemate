import { createContext, useContext } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "./apiClient";

const RecipeContext = createContext();

export function RecipeProvider({ children }) {
  const queryClient = useQueryClient();

  // Mengambil seluruh data resep
  const { data: recipes, isLoading, error } = useQuery({
    queryKey: ["recipes"],
    queryFn: async () => {
      const response = await apiClient.get("/recipes");
      return response.data;
    },
  });

  // Menambahkan resep
  const addRecipe = useMutation({
    mutationFn: async (newRecipe) => {
      const response = await apiClient.post("/recipes", newRecipe);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recipes"] });
    },
  });

  // Mengubah resep
  const updateRecipe = useMutation({
    mutationFn: async ({ id, updatedRecipe }) => {
      const response = await apiClient.put(`/recipes/${id}`, updatedRecipe);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recipes"] });
    },
  });

  // Menghapus resep
  const deleteRecipe = useMutation({
    mutationFn: async (id) => {
      const response = await apiClient.delete(`/recipes/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recipes"] });
    },
  });

  return (
    <RecipeContext.Provider
      value={{
        recipes,
        isLoading,
        error,
        addRecipe,
        updateRecipe,
        deleteRecipe,
      }}
    >
      {children}
    </RecipeContext.Provider>
  );
}

export function useRecipes() {
  return useContext(RecipeContext);
}
