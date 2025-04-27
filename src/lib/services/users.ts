import { db } from "@/lib/firebase";
import { UserProfile } from "@/contexts/AuthContext";
import { 
  ref, 
  get, 
  set, 
  update, 
  onValue, 
  off,
  query,
  orderByChild,
  equalTo
} from "firebase/database";

/**
 * Helper function to transform Firebase Realtime Database snapshot to UserProfile
 */
const snapshotToUserProfile = (snapshot: any, id?: string): UserProfile | null => {
  if (!snapshot.exists()) return null;
  
  const data = snapshot.val();
  return {
    uid: id || snapshot.key,
    ...data
  };
};

/**
 * Get all active users (online users)
 */
export const getActiveUsers = async (): Promise<UserProfile[]> => {
  try {
    const usersQuery = query(
      ref(db, "users"),
      orderByChild("status"),
      equalTo("online")
    );
    
    const snapshot = await get(usersQuery);
    const users: UserProfile[] = [];
    
    snapshot.forEach((childSnapshot) => {
      const user = snapshotToUserProfile(childSnapshot);
      if (user) users.push(user);
    });
    
    return users;
  } catch (error) {
    console.error("Error getting active users:", error);
    throw error;
  }
};

/**
 * Get all users in the system
 */
export const getAllUsers = async (): Promise<UserProfile[]> => {
  try {
    const snapshot = await get(ref(db, "users"));
    const users: UserProfile[] = [];
    
    snapshot.forEach((childSnapshot) => {
      const user = snapshotToUserProfile(childSnapshot);
      if (user) users.push(user);
    });
    
    return users;
  } catch (error) {
    console.error("Error getting all users:", error);
    throw error;
  }
};

/**
 * Get a specific user's profile
 */
export const getUserProfile = async (userId: string): Promise<UserProfile | null> => {
  try {
    const snapshot = await get(ref(db, `users/${userId}`));
    return snapshotToUserProfile(snapshot, userId);
  } catch (error) {
    console.error("Error getting user profile:", error);
    throw error;
  }
};

/**
 * Listen to user profile changes in real-time
 */
export const listenToUserProfile = (
  userId: string,
  callback: (user: UserProfile | null) => void
) => {
  const userRef = ref(db, `users/${userId}`);
  
  const unsubscribe = onValue(userRef, (snapshot) => {
    callback(snapshotToUserProfile(snapshot, userId));
  });
  
  return () => off(userRef, 'value', unsubscribe);
};

/**
 * Send a friend request
 */
export const sendFriendRequest = async (
  senderId: string,
  receiverId: string
): Promise<void> => {
  try {
    await update(ref(db, `users/${receiverId}/friendRequests`), {
      [senderId]: true
    });
  } catch (error) {
    console.error("Error sending friend request:", error);
    throw error;
  }
};

/**
 * Accept a friend request
 */
export const acceptFriendRequest = async (
  userId: string,
  friendId: string
): Promise<void> => {
  try {
    const updates: Record<string, any> = {};
    
    // Remove from friend requests
    updates[`users/${userId}/friendRequests/${friendId}`] = null;
    updates[`users/${friendId}/friendRequests/${userId}`] = null;
    
    // Add to friends list
    updates[`users/${userId}/friends/${friendId}`] = true;
    updates[`users/${friendId}/friends/${userId}`] = true;
    
    await update(ref(db), updates);
  } catch (error) {
    console.error("Error accepting friend request:", error);
    throw error;
  }
};

/**
 * Decline a friend request
 */
export const declineFriendRequest = async (
  userId: string,
  friendId: string
): Promise<void> => {
  try {
    await update(ref(db, `users/${userId}/friendRequests`), {
      [friendId]: null
    });
  } catch (error) {
    console.error("Error declining friend request:", error);
    throw error;
  }
};

/**
 * Remove a friend
 */
export const removeFriend = async (
  userId: string,
  friendId: string
): Promise<void> => {
  try {
    const updates: Record<string, any> = {};
    updates[`users/${userId}/friends/${friendId}`] = null;
    updates[`users/${friendId}/friends/${userId}`] = null;
    
    await update(ref(db), updates);
  } catch (error) {
    console.error("Error removing friend:", error);
    throw error;
  }
};

/**
 * Get a user's friends list
 */
export const getFriendsList = async (userId: string): Promise<UserProfile[]> => {
  try {
    const userRef = ref(db, `users/${userId}`);
    const snapshot = await get(userRef);
    
    if (!snapshot.exists()) return [];
    
    const userData = snapshot.val();
    if (!userData.friends) return [];
    
    const friendIds = Object.keys(userData.friends);
    if (friendIds.length === 0) return [];
    
    const friends: UserProfile[] = [];
    
    // Get each friend's profile
    for (const friendId of friendIds) {
      const friendSnapshot = await get(ref(db, `users/${friendId}`));
      const friend = snapshotToUserProfile(friendSnapshot, friendId);
      if (friend) friends.push(friend);
    }
    
    return friends;
  } catch (error) {
    console.error("Error getting friends list:", error);
    throw error;
  }
};

/**
 * Listen to friends list changes in real-time
 */
export const listenToFriendsList = (
  userId: string,
  callback: (friends: UserProfile[]) => void
) => {
  const friendsRef = ref(db, `users/${userId}/friends`);
  
  const unsubscribe = onValue(friendsRef, async (snapshot) => {
    if (!snapshot.exists()) {
      callback([]);
      return;
    }
    
    const friendIds = Object.keys(snapshot.val());
    const friends: UserProfile[] = [];
    
    for (const friendId of friendIds) {
      const friendSnapshot = await get(ref(db, `users/${friendId}`));
      const friend = snapshotToUserProfile(friendSnapshot, friendId);
      if (friend) friends.push(friend);
    }
    
    callback(friends);
  });
  
  return () => off(friendsRef, 'value', unsubscribe);
};
