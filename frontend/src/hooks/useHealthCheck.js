import { useCallback, useEffect, useState } from "react";
import { fetchHealthStatus } from "../services/api";

export function useHealthCheck() {
  const [status, setStatus] = useState("checking"); // checking | healthy | error
  const [healthData, setHealthData] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [lastChecked, setLastChecked] = useState(null);

  const checkHealth = useCallback(async () => {
    setStatus("checking");
    setErrorMessage(null);
    try {
      const payload = await fetchHealthStatus();
      setHealthData(payload.data);
      setStatus("healthy");
      setLastChecked(new Date());
    } catch (err) {
      const message =
        err.response?.data?.error?.message ||
        err.message ||
        "Unable to reach RentSure AI backend.";
      setErrorMessage(message);
      setStatus("error");
      setLastChecked(new Date());
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  return {
    status,
    healthData,
    errorMessage,
    lastChecked,
    recheck: checkHealth,
  };
}
