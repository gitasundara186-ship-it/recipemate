import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";

import "./index.css";
import App from "./App.jsx";
import { RecipeProvider } from "./utils/RecipeContext";

const queryClient = new QueryClient();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <RecipeProvider>
          <App />
          <Toaster position="top-right" />
        </RecipeProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>
);
