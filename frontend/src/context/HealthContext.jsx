import { createContext, useContext } from "react";
import { useHealthCheck } from "../hooks/useHealthCheck";

const HealthContext = createContext({
  status: "checking",
  healthData: null,
  errorMessage: null,
  lastChecked: null,
  recheck: () => {},
});

export function HealthProvider({ children }) {
  const health = useHealthCheck();
  return (
    <HealthContext.Provider value={health}>{children}</HealthContext.Provider>
  );
}

export function useHealth() {
  return useContext(HealthContext);
}
