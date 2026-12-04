import { useEffect } from "react";

export default function useDocumentTitle(title, description) {
  useEffect(() => {
    // 1. Ubah judul tab browser (<title>)
    if (title) {
      document.title = title;
    }

    // 2. Ubah atau buat <meta name="description"> secara dinamis
    if (description) {
      let metaDescription = document.querySelector('meta[name="description"]');
      if (!metaDescription) {
        metaDescription = document.createElement("meta");
        metaDescription.name = "description";
        document.head.appendChild(metaDescription);
      }
      metaDescription.setAttribute("content", description);
    }
  }, [title, description]);
}