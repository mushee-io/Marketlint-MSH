import React, { createContext, useContext, useState } from "react";

interface CommandSheetContextType {
  isOpen: boolean;
  openCommandSheet: () => void;
  closeCommandSheet: () => void;
}

const CommandSheetContext = createContext<CommandSheetContextType | null>(null);

export function CommandSheetProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <CommandSheetContext.Provider
      value={{
        isOpen,
        openCommandSheet: () => setIsOpen(true),
        closeCommandSheet: () => setIsOpen(false),
      }}
    >
      {children}
    </CommandSheetContext.Provider>
  );
}

export function useCommandSheet() {
  const ctx = useContext(CommandSheetContext);
  if (!ctx) throw new Error("useCommandSheet must be inside CommandSheetProvider");
  return ctx;
}
