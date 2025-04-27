import { createContext, useContext, useEffect, useState } from 'react';
import { 
  User, 
  createUserWithEmailAndPassword, 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  signInWithPopup, 
  signOut,
  updateProfile
} from 'firebase/auth';
import { auth, googleProvider, db } from '@/lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { getDefaultGroup } from "@/lib/services/rooms";

interface AuthContextType {
  currentUser: User | null;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  loading: boolean;
  signUp: (email: string, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  createUserProfile: (profile: Partial<UserProfile>) => Promise<void>;
}

export interface UserProfile {
  uid: string;
  username: string;
  email: string;
  age?: number;
  gender?: string;
  about?: string;
  photoURL?: string;
  isAdmin?: boolean;
  friends?: string[];
  friendRequests?: string[];
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          
          if (userDoc.exists()) {
            const userData = userDoc.data() as Omit<UserProfile, 'uid'>;
            setUserProfile({ uid: user.uid, ...userData });
            setIsAdmin(userData.isAdmin === true);
            
            // Check for default group and redirect if needed
            const defaultGroupId = await getDefaultGroup();
            if (defaultGroupId) {
              window.location.href = `/chat?room=${defaultGroupId}`;
            }
          } else {
            // If the user document doesn't exist but the user is authenticated
            // They might have signed in with Google for the first time
            // We'll create a minimal profile for them
            if (user.email) {
              const minimalProfile = {
                uid: user.uid,
                username: user.displayName || user.email.split('@')[0],
                email: user.email,
                photoURL: user.photoURL || '',
                isAdmin: false,
                friends: [],
                friendRequests: []
              };
              setUserProfile(minimalProfile);
              await setDoc(doc(db, 'users', user.uid), minimalProfile);
            }
          }
        } catch (error) {
          console.error("Error fetching user profile:", error);
        }
      } else {
        setUserProfile(null);
        setIsAdmin(false);
      }
      
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const signUp = async (email: string, password: string) => {
    await createUserWithEmailAndPassword(auth, email, password);
  };

  const login = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const loginWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const logout = async () => {
    await signOut(auth);
  };

  const createUserProfile = async (profile: Partial<UserProfile>) => {
    if (!currentUser) return;
    
    try {
      const userRef = doc(db, 'users', currentUser.uid);
      
      if (profile.username && currentUser.displayName !== profile.username) {
        await updateProfile(currentUser, { displayName: profile.username });
      }
      
      if (profile.photoURL && currentUser.photoURL !== profile.photoURL) {
        await updateProfile(currentUser, { photoURL: profile.photoURL });
      }
      
      await setDoc(userRef, {
        username: profile.username || currentUser.displayName || currentUser.email?.split('@')[0],
        email: currentUser.email,
        age: profile.age,
        gender: profile.gender,
        about: profile.about,
        photoURL: profile.photoURL || currentUser.photoURL,
        isAdmin: false, // Regular users are not admins by default
        friends: profile.friends || [],
        friendRequests: profile.friendRequests || []
      }, { merge: true });

      // Update local state
      const updatedProfile = await getDoc(userRef);
      if (updatedProfile.exists()) {
        setUserProfile({ uid: currentUser.uid, ...updatedProfile.data() as Omit<UserProfile, 'uid'> });
      }
    } catch (error) {
      console.error("Error creating user profile:", error);
      throw error;
    }
  };

  const value = {
    currentUser,
    userProfile,
    isAdmin,
    loading,
    signUp,
    login,
    loginWithGoogle,
    logout,
    createUserProfile
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
