import { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import apiClient from "../../utils/apiClient";
import useDocumentTitle from "../../hooks/useDocumentTitle";
import useAiChatStore from "../../store/useAiChatStore";

const resolveRecipeImage = (imagePath) => {
  if (!imagePath) return null;
  if (imagePath.startsWith("http")) return imagePath;
  const cleanPath = imagePath.replace(/^\/+/, "");
  if (cleanPath.startsWith("images/") || cleanPath.startsWith("storage/")) {
    return `http://localhost:8000/${cleanPath}`;
  }
  return `http://localhost:8000/storage/${cleanPath}`;
};



export default function GenerateRecipe() {
  useDocumentTitle(
    "Asisten Memasak AI | RecipeMate",
    "Tanyakan ide masakan dari bahan yang ada di kulkasmu kepada RecipeMate AI."
  );

  const [message, setMessage] = useState("");
  const { messages, addMessage, clearMessages } = useAiChatStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSend = async (e) => {
    e.preventDefault();

    if (!message.trim() || loading) return;

    const userMessage = message.trim();

    const history = messages.map((item) => ({
      role: item.role,
      content: item.content,
    }));

    addMessage({ role: "user", content: userMessage });

    setMessage("");
    setLoading(true);
    setError("");

    try {
      const response = await apiClient.post("/generate-recipe", {
        message: userMessage,
        history,
      });

      addMessage({
        role: "assistant",
        content: response.data.data.reply,
        recipes: response.data.data.matched_recipes || [],
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Gagal menghubungi AI. Silakan coba lagi."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleNewChat = () => {
    clearMessages();
    setMessage("");
    setError("");
  };

  return (
    <div className="min-h-screen bg-[#F5EFE6] px-4 py-8 md:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 bg-[#E8D8C3] text-[#8B5E3C] px-4 py-2 rounded-full text-sm font-semibold mb-4">
            ✨ Your Personal Cooking Assistant
          </div>

          <h1 className="text-3xl md:text-4xl font-bold text-[#4B3621] mb-3">
            Ask RecipeMate AI
          </h1>

          <p className="text-[#796653] max-w-2xl mx-auto">
            Sebutkan <strong>bahan-bahan makanan</strong> yang tersedia di kulkas atau dapurmu.
            RecipeMate AI akan mencocokkannya dengan katalog resep kami!
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E8D8C3] shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#E8D8C3]">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-[#E8D8C3] flex items-center justify-center text-xl">
                👩‍🍳
              </div>

              <div>
                <h2 className="font-bold text-[#4B3621]">
                  RecipeMate AI
                </h2>
                <p className="text-xs text-green-600">
                  Your cooking assistant
                </p>
              </div>
            </div>

            <button
              onClick={handleNewChat}
              disabled={loading}
              className="text-sm text-[#8B5E3C] font-semibold hover:text-[#4B3621] disabled:opacity-50"
            >
              + New Chat
            </button>
          </div>

          <div className="h-[480px] overflow-y-auto p-5 md:p-7 space-y-5 bg-[#FAF7F2]">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center text-center h-full">
                <div className="text-5xl mb-5">🍳</div>

                <h3 className="text-xl font-bold text-[#4B3621] mb-2">
                  What are we cooking today?
                </h3>

                <p className="text-sm text-[#796653] max-w-sm mb-6">
                  Mulai percakapan dengan memberi tahu bahan makanan
                  yang tersedia di dapurmu.
                </p>

                <div className="flex flex-wrap justify-center gap-2">
                  {[
                    "Telur, nasi putih, dan bawang putih",
                    "Ayam, kecap manis, dan cabai",
                    "Tahu, tempe, kecap manis, dan cabai",
                  ].map((suggestion) => (
                    <button
                      key={suggestion}
                      onClick={() => setMessage(suggestion)}
                      className="bg-white border border-[#E8D8C3] text-[#8B5E3C] px-4 py-2 rounded-full text-sm hover:bg-[#E8D8C3] transition"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((item, index) => (
              <div
                key={index}
                className={`flex ${
                  item.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[92%] md:max-w-[85%] rounded-2xl px-4 py-3 ${
                    item.role === "user"
                      ? "bg-[#8B5E3C] text-white rounded-br-sm"
                      : "bg-white border border-[#E8D8C3] text-[#4B3621] rounded-bl-sm"
                  }`}
                >
                  <p className="text-xs font-semibold mb-2 opacity-70">
                    {item.role === "user" ? "You" : "RecipeMate AI"}
                  </p>

                  {item.role === "assistant" ? (
                    <div>
                      <div className="text-sm leading-relaxed space-y-2 [&>h1]:text-lg [&>h1]:font-bold [&>h2]:text-base [&>h2]:font-bold [&>h2]:mt-3 [&>h3]:font-semibold [&>ul]:list-disc [&>ul]:pl-5 [&>ol]:list-decimal [&>ol]:pl-5 [&>hr]:my-3 [&>hr]:border-[#E8D8C3]">
                        <ReactMarkdown>{item.content}</ReactMarkdown>
                      </div>

                      {item.recipes && item.recipes.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                          {item.recipes.map((recipe) => (
                            <div
                              key={recipe.id}
                              className="bg-[#FAF7F2] rounded-2xl overflow-hidden border border-[#E8D8C3] shadow-sm hover:shadow-md transition flex flex-col"
                            >
                              <div className="h-40 w-full bg-[#EFE5D8] overflow-hidden flex items-center justify-center">
                                {resolveRecipeImage(recipe.image) ? (
                                  <img
                                    src={resolveRecipeImage(recipe.image)}
                                    alt={recipe.title}
                                    onError={(e) => {
                                      e.currentTarget.style.display = "none";
                                    }}
                                    className="w-full h-full object-cover"
                                    />
                                    ) : (
                                      <span className="text-4xl">🍽️</span>
                                    )}
                                  </div>


                              <div className="p-4 flex-1 flex flex-col justify-between bg-white">
                                <div>
                                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#8B5E3C]">
                                    {recipe.category}
                                  </span>

                                  <h4 className="text-base font-bold text-[#4B3621] mt-1">
                                    {recipe.title}
                                  </h4>

                                  <p className="text-xs text-[#796653] mt-1.5 line-clamp-2">
                                    {recipe.description}
                                  </p>
                                </div>

                                <Link
                                  to={`/recipe/${recipe.slug || recipe.id}`}
                                  className="mt-4 block w-full text-center bg-[#5C4026] hover:bg-[#4B3621] text-white text-sm font-medium py-2 px-4 rounded-full transition"
                                >
                                  View Recipe
                                </Link>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                      {item.content}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-[#E8D8C3] rounded-2xl rounded-bl-sm px-4 py-3">
                  <p className="text-sm text-[#8B5E3C] animate-pulse">
                    RecipeMate AI sedang berpikir...
                  </p>
                </div>
              </div>
            )}

            {error && (
              <p className="text-sm text-red-600 text-center">
                {error}
              </p>
            )}

            <div ref={bottomRef} />
          </div>

          <form onSubmit={handleSend} className="p-4 border-t border-[#E8D8C3]">
            <div className="flex items-end gap-3 bg-[#FAF7F2] border border-[#D8C3AA] rounded-2xl p-2">
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend(e);
                  }
                }}
                placeholder="Sebutkan bahan yang kamu punya (contoh: ayam, bawang bombay, kecap)..."
                rows={2}
                className="flex-1 bg-transparent resize-none outline-none text-sm text-[#4B3621] p-2"
              />

              <button
                type="submit"
                disabled={loading || !message.trim()}
                className="bg-[#8B5E3C] text-white w-11 h-11 rounded-xl hover:bg-[#6F4E37] transition disabled:opacity-40 flex items-center justify-center"
              >
                ➤
              </button>
            </div>

            <p className="text-xs text-[#A07856] mt-2 text-center">
              RecipeMate AI can make mistakes. Always check cooking instructions.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
