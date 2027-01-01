import { createSlice, PayloadAction } from "@reduxjs/toolkit";

type TAssistantState = {
  isOpen: boolean;
  // asked from outside the panel (the hero search); the id tells two equal questions apart
  question: { id: number; text: string } | null;
};

const initialState: TAssistantState = { isOpen: false, question: null };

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
  },
});

export const { openAssistant, closeAssistant } = assistantSlice.actions;
export default assistantSlice.reducer;
