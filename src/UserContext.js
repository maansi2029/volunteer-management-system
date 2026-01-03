import { createContext, useContext, useEffect, useState } from "react";
import { auth, db } from "./firebase";
import { doc, getDoc } from "firebase/firestore";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";

const UserContext = createContext();

export const UserProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [role, setRole] = useState(null);      // ✅ FIXED - defined properly
  const [loading, setLoading] = useState(true);

  // Login function
  const login = async (email, password) => {
    const userCred = await signInWithEmailAndPassword(auth, email, password);

    const uid = userCred.user.uid;
    const ref = doc(db, "volunteers", uid);
    const snap = await getDoc(ref);

    if (snap.exists()) {
      const data = snap.data();
      setCurrentUser({ uid, ...data });
      setRole(data.role || "volunteer");   // ✅ FIXED
    }

    return userCred;
  };

  // Logout function
  const logout = async () => {
    await signOut(auth);
    setCurrentUser(null);
    setRole(null);
  };

  // Handle refresh
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setCurrentUser(null);
        setRole(null);
        setLoading(false);
        return;
      }

      const ref = doc(db, "volunteers", user.uid);
      const snap = await getDoc(ref);

      if (snap.exists()) {
        const data = snap.data();
        setCurrentUser({ uid: user.uid, ...data });
        setRole(data.role || "volunteer");
      }

      setLoading(false);
    });

    return unsubscribe;
  }, []);

  return (
    <UserContext.Provider
      value={{
        currentUser,
        role,
        setRole,     // ✅ FIXED — exported properly
        login,
        logout,
      }}
    >
      {!loading && children}
    </UserContext.Provider>
  );
};

export const useUser = () => useContext(UserContext);
