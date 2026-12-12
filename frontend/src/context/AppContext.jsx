import { createContext, useContext } from "react";

const AppContext = createContext({
  appName: import.meta.env.VITE_APP_NAME || "RentSure AI",
  tagline: "Smart Rentals. Transparent Protection.",
});

export function AppProvider({ children }) {
  const value = {
    appName: import.meta.env.VITE_APP_NAME || "RentSure AI",
    tagline: "Smart Rentals. Transparent Protection.",
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppMeta() {
  return useContext(AppContext);
}
