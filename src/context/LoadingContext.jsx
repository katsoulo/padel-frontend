import { createContext, useContext, useState, useCallback } from "react";

const LoadingContext = createContext(null);

export function LoadingProvider({ children }) {
  const [activeRequests, setActiveRequests] = useState(0);

  const startRequest = useCallback(() => {
    setActiveRequests((c) => c + 1);
  }, []);

  const endRequest = useCallback(() => {
    setActiveRequests((c) => Math.max(0, c - 1));
  }, []);

  return (
    <LoadingContext.Provider value={{ isLoading: activeRequests > 0, startRequest, endRequest }}>
      {children}
    </LoadingContext.Provider>
  );
}

export const useLoading = () => useContext(LoadingContext);