import { createSlice, PayloadAction } from "@reduxjs/toolkit";

type TAssistantState = {
  isOpen: boolean;
  // asked from outside the panel (the hero search); the id tells two equal questions apart
  question: { id: number; text: string } | null;
  // a new number starts a new, empty conversation
  conversation: number;
};

const initialState: TAssistantState = { isOpen: false, question: null, conversation: 1 };

const assistantSlice = createSlice({
  name: "assistant",
  initialState,
  reducers: {
    // opens the panel, and asks straight away when given a question
    openAssistant: (state, action: PayloadAction<string | undefined>) => {
      state.isOpen = true;
      const text = action.payload?.trim();
      if (text) state.question = { id: (state.question?.id ?? 0) + 1, text };
    },
    closeAssistant: (state) => {
      state.isOpen = false;
    },
    // on logout: the next person in this browser must not see the conversation
    resetAssistant: (state) => ({ ...initialState, conversation: state.conversation + 1 }),
  },
});

export const { openAssistant, closeAssistant, resetAssistant } = assistantSlice.actions;
export default assistantSlice.reducer;
