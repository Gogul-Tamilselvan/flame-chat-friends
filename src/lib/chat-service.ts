import { db } from "@/lib/firebase";
import { Message } from "@/components/chat/ChatMessage";
import { UserProfile } from "@/contexts/AuthContext";
import { 
  collection, 
  query, 
  orderBy, 
  limit, 
  onSnapshot,
  addDoc,
  serverTimestamp,
  doc,
  getDoc,
  updateDoc,
  arrayUnion,
  arrayRemove,
  getDocs,
  where,
  setDoc
} from "firebase/firestore";

interface DefaultGroupSettings {
  defaultGroupId: string;
}

// Add new functions for default group settings
export const setDefaultGroup = async (groupId: string) => {
  try {
    await setDoc(doc(db, 'settings', 'defaultGroup'), {
      defaultGroupId: groupId
    });
  } catch (error) {
    console.error("Error setting default group:", error);
    throw error;
  }
};

export const getDefaultGroup = async (): Promise<string | null> => {
  try {
    const settingsDoc = await getDoc(doc(db, 'settings', 'defaultGroup'));
    if (settingsDoc.exists()) {
      return settingsDoc.data().defaultGroupId;
    }
    return null;
  } catch (error) {
    console.error("Error getting default group:", error);
    throw error;
  }
};

const MESSAGES_LIMIT = 50;

// Function to listen for new messages in a group chat
export const listenToGroupMessages = (
  callback: (messages: Message[]) => void
) => {
  const messagesRef = collection(db, "messages");
  const q = query(messagesRef, orderBy("createdAt"), limit(MESSAGES_LIMIT));

  return onSnapshot(q, (querySnapshot) => {
    const messages: Message[] = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as Message[];
    callback(messages);
  });
};

// Function to listen for new messages in a private chat
export const listenToPrivateMessages = (
  userUid: string,
  otherUserUid: string,
  callback: (messages: Message[]) => void
) => {
  const chatRoomId =
    userUid < otherUserUid ? `${userUid}_${otherUserUid}` : `${otherUserUid}_${userUid}`;

  const messagesRef = collection(db, "privateChats", chatRoomId, "messages");
  const q = query(messagesRef, orderBy("createdAt"), limit(MESSAGES_LIMIT));

  return onSnapshot(q, (querySnapshot) => {
    const messages: Message[] = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as Message[];
    callback(messages);
  });
};

interface ChatRoom {
  id: string;
  name: string;
}

// Function to get all chat rooms
export const getAllChatRooms = async (): Promise<ChatRoom[]> => {
  try {
    const chatRoomsRef = collection(db, "chatRooms");
    const querySnapshot = await getDocs(chatRoomsRef);
    
    const chatRooms: ChatRoom[] = querySnapshot.docs.map(doc => ({
      id: doc.id,
      name: doc.data().name
    }));
    
    return chatRooms;
  } catch (error) {
    console.error("Error getting chat rooms:", error);
    throw error;
  }
};

// Function to send a new message to a group chat
export const sendMessage = async (text: string, senderUsername: string, senderPhotoURL: string | null, senderId: string) => {
  try {
    await addDoc(collection(db, "messages"), {
      text,
      senderUsername,
      senderId,
      senderPhotoURL,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.error("Error sending message:", error);
    throw error;
  }
};

// Function to send a new message to a private chat
export const sendPrivateMessage = async (
  text: string,
  senderUsername: string,
  senderPhotoURL: string | null,
  senderId: string,
  receiverId: string
) => {
  try {
    const chatRoomId =
      senderId < receiverId ? `${senderId}_${receiverId}` : `${receiverId}_${senderId}`;

    await addDoc(collection(db, "privateChats", chatRoomId, "messages"), {
      text,
      senderUsername,
      senderId,
      senderPhotoURL,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.error("Error sending private message:", error);
    throw error;
  }
};

// Function to get active users (excluding the current user)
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

// Function to get a user profile by ID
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

// Function to send a friend request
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

// Function to accept a friend request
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

// Function to decline a friend request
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

// Function to get the list of friends for a user
export const getFriendsList = async (userId: string): Promise<UserProfile[]> => {
  try {
    const userRef = doc(db, "users", userId);
    const userDoc = await getDoc(userRef);

    if (userDoc.exists() && userDoc.data().friends) {
      const friendIds = userDoc.data().friends as string[];
      
      // Fetch all friend documents in one go
      const q = query(collection(db, "users"), where("__name__", "in", friendIds.map(id => `users/${id}`)));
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
