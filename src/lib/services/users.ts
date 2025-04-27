
import { db } from "@/lib/firebase";
import { UserProfile } from "@/contexts/AuthContext";
import { 
  collection, 
  doc,
  getDoc,
  updateDoc,
  arrayUnion,
  arrayRemove,
  getDocs,
  query,
  where
} from "firebase/firestore";

export const getActiveUsers = async (): Promise<UserProfile[]> => {
  try {
    const usersRef = collection(db, "users");
    const querySnapshot = await getDocs(usersRef);
    
    const users: UserProfile[] = querySnapshot.docs.map(doc => ({
      uid: doc.id,
      ...doc.data(),
    })) as UserProfile[];
    
    return users;
  } catch (error) {
    console.error("Error getting active users:", error);
    throw error;
  }
};

export const getAllUsers = async (): Promise<UserProfile[]> => {
  try {
    const usersRef = collection(db, "users");
    const querySnapshot = await getDocs(usersRef);
    
    const users: UserProfile[] = querySnapshot.docs.map(doc => ({
      uid: doc.id,
      ...doc.data(),
    })) as UserProfile[];
    
    return users;
  } catch (error) {
    console.error("Error getting all users:", error);
    throw error;
  }
};

export const getUserProfile = async (userId: string): Promise<UserProfile | null> => {
  try {
    const userRef = doc(db, "users", userId);
    const docSnapshot = await getDoc(userRef);
    
    if (docSnapshot.exists()) {
      return {
        uid: docSnapshot.id,
        ...docSnapshot.data(),
      } as UserProfile;
    } else {
      return null;
    }
  } catch (error) {
    console.error("Error getting user profile:", error);
    throw error;
  }
};

export const sendFriendRequest = async (
  senderId: string,
  receiverId: string
): Promise<void> => {
  try {
    const userRef = doc(db, "users", receiverId);
    await updateDoc(userRef, {
      friendRequests: arrayUnion(senderId),
    });
  } catch (error) {
    console.error("Error sending friend request:", error);
    throw error;
  }
};

export const acceptFriendRequest = async (
  userId: string,
  friendId: string
): Promise<void> => {
  try {
    const userRef = doc(db, "users", userId);
    await updateDoc(userRef, {
      friends: arrayUnion(friendId),
      friendRequests: arrayRemove(friendId),
    });

    const friendRef = doc(db, "users", friendId);
    await updateDoc(friendRef, {
      friends: arrayUnion(userId),
    });
  } catch (error) {
    console.error("Error accepting friend request:", error);
    throw error;
  }
};

export const declineFriendRequest = async (
  userId: string,
  friendId: string
): Promise<void> => {
  try {
    const userRef = doc(db, "users", userId);
    await updateDoc(userRef, {
      friendRequests: arrayRemove(friendId),
    });
  } catch (error) {
    console.error("Error declining friend request:", error);
    throw error;
  }
};

export const getFriendsList = async (userId: string): Promise<UserProfile[]> => {
  try {
    const userRef = doc(db, "users", userId);
    const userDoc = await getDoc(userRef);

    if (userDoc.exists() && userDoc.data().friends) {
      const friendIds = userDoc.data().friends as string[];
      
      if (friendIds.length === 0) {
        return [];
      }
      
      const usersRef = collection(db, "users");
      const q = query(usersRef, where("__name__", "in", friendIds));
      const querySnapshot = await getDocs(q);

      const friends: UserProfile[] = querySnapshot.docs.map(doc => ({
        uid: doc.id,
        ...doc.data(),
      })) as UserProfile[];

      return friends;
    } else {
      return [];
    }
  } catch (error) {
    console.error("Error getting friends list:", error);
    throw error;
  }
};
