import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, loginWithGoogle, loginWithEmail as firebaseLoginWithEmail, logout as firebaseLogout } from '../firebase';

interface FirebaseContextType {
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  login: () => Promise<void>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  logout: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextType>({ 
  user: null, 
  loading: true, 
  isAdmin: false,
  login: async () => {},
  loginWithEmail: async () => {},
  logout: async () => {}
});

export const useFirebase = () => useContext(FirebaseContext);

export const ADMIN_EMAILS = new Set(["jadovdav@gmail.com", "info.rexsoccer@gmail.com"]);

export const FirebaseProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const userRef = doc(db, 'users', currentUser.uid);
        try {
          const userDoc = await getDoc(userRef);
          const normalizedEmail = currentUser.email?.toLowerCase() ?? "";
          const isBootstrappedAdmin = Boolean(
            currentUser.emailVerified && ADMIN_EMAILS.has(normalizedEmail)
          );
          
          if (!userDoc.exists()) {
            await setDoc(userRef, {
              uid: currentUser.uid,
              email: currentUser.email,
              displayName: currentUser.displayName,
              photoURL: currentUser.photoURL,
              role: isBootstrappedAdmin ? 'admin' : 'client',
              lastLogin: serverTimestamp()
            });
            setIsAdmin(isBootstrappedAdmin);
          } else {
            const userData = userDoc.data();
            setIsAdmin(userData.role === 'admin' || isBootstrappedAdmin);
            await setDoc(userRef, { 
              lastLogin: serverTimestamp(),
              ...(isBootstrappedAdmin && userData.role !== 'admin' ? { role: 'admin' } : {})
            }, { merge: true });
          }
        } catch (error) {
          console.error("Error syncing user profile:", error);
          const normalizedEmail = currentUser.email?.toLowerCase() ?? "";
          setIsAdmin(Boolean(currentUser.emailVerified && ADMIN_EMAILS.has(normalizedEmail)));
        }
      } else {
        setIsAdmin(false);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async () => {
    try {
      await loginWithGoogle();
    } catch (error) {
      console.error("Login error:", error);
    }
  };

  const loginWithEmail = async (email: string, pass: string) => {
    try {
      await firebaseLoginWithEmail(email, pass);
    } catch (error) {
      console.error("Login error:", error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      await firebaseLogout();
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return (
    <FirebaseContext.Provider value={{ user, loading, isAdmin, login, loginWithEmail, logout }}>
      {children}
    </FirebaseContext.Provider>
  );
};
