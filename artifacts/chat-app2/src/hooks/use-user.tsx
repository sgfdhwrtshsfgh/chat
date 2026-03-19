import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";

interface UserContextType {
  username: string | null;
  setUsername: (name: string) => void;
  logout: () => void;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
  const [username, setUsernameState] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("chat_username");
    if (stored) {
      setUsernameState(stored);
    }
    setIsLoaded(true);
  }, []);

  const setUsername = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    localStorage.setItem("chat_username", trimmed);
    sessionStorage.setItem("chat_just_joined", "true");
    setUsernameState(trimmed);
  };

  const logout = () => {
    localStorage.removeItem("chat_username");
    sessionStorage.removeItem("chat_just_joined");
    setUsernameState(null);
  };

  // Don't render until we've checked localStorage to avoid hydration flashes
  if (!isLoaded) return null;

  return (
    <UserContext.Provider value={{ username, setUsername, logout }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
}
