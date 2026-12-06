import { create } from "zustand";

const useAiChatStore = create((set) => ({
  // State
  messages: [],

  // Actions
  addMessage: (newMessage) =>
    set((state) => ({
      messages: [...state.messages, newMessage],
    })),
  clearMessages: () => set({ messages: [] }),
}));

export default useAiChatStore;