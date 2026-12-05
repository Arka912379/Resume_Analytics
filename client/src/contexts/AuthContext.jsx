// src/context/AuthContext.jsx
import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signInWithPopup } from "firebase/auth";
import { auth, Provider, githubProvider } from "../lib/firebase";

import useUserStore from "../stores/userStore.js";

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [localuser,setLocaluser]= useState(null)
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  // Google Login
  const googleSignIn = async () => {
    const result = await signInWithPopup(auth, Provider);
    useUserStore.getState().sessionChanged();
    return result;
  };

  // GitHub Login
  const githubSignIn = async () => {
    const result = await signInWithPopup(auth, githubProvider);
    useUserStore.getState().sessionChanged();
    return result;
  };

  // Logout
  const logout = useUserStore((state) => state.logout);

  return (
    <AuthCtx.Provider
      value={{ user, loading, googleSignIn, githubSignIn, logout ,localuser,setLocaluser }}
    >
      {children}
    </AuthCtx.Provider>
  );
}

export const useAuth = () => useContext(AuthCtx);
