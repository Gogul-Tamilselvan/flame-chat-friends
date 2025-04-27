
import { db, storage } from "@/lib/firebase";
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
  setDoc,
  Timestamp
} from "firebase/firestore";
import { ref, uploadString, getDownloadURL } from "firebase/storage";

// Define the Message type here and export it
export interface Message {
  id: string;
  text?: string;
  imageUrl?: string;
  senderId: string;
  senderName?: string;
  senderPhotoURL?: string | null;
  timestamp?: Timestamp;
  // Add any other fields that might be in messages
}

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

// Function to create a new chat room
export const createChatRoom = async (roomName: string) => {
  try {
    await addDoc(collection(db, "chatRooms"), {
      name: roomName,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.error("Error creating chat room:", error);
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

// Add the missing functions for text and image messages
export const sendTextMessage = async (
  text: string,
  senderId: string,
  senderName: string,
  senderPhotoURL?: string | null,
  isPrivate: boolean = false,
  receiverId?: string
) => {
  try {
    if (isPrivate && receiverId) {
      // Send to private chat
      const chatRoomId =
        senderId < receiverId ? `${senderId}_${receiverId}` : `${receiverId}_${senderId}`;
      
      await addDoc(collection(db, "privateChats", chatRoomId, "messages"), {
        text,
        senderId,
        senderName,
        senderPhotoURL,
        timestamp: serverTimestamp(),
      });
    } else {
      // Send to group chat
      await addDoc(collection(db, "messages"), {
        text,
        senderId,
        senderName,
        senderPhotoURL,
        timestamp: serverTimestamp(),
      });
    }
  } catch (error) {
    console.error("Error sending text message:", error);
    throw error;
  }
};

export const sendImageMessage = async (
  imageDataUrl: string,
  senderId: string,
  senderName: string,
  senderPhotoURL?: string | null,
  isPrivate: boolean = false,
  receiverId?: string
) => {
  try {
    // Upload image to storage
    const imageRef = ref(storage, `chat-images/${Date.now()}`);
    await uploadString(imageRef, imageDataUrl, 'data_url');
    const imageUrl = await getDownloadURL(imageRef);
    
    if (isPrivate && receiverId) {
      // Send to private chat
      const chatRoomId =
        senderId < receiverId ? `${senderId}_${receiverId}` : `${receiverId}_${senderId}`;
      
      await addDoc(collection(db, "privateChats", chatRoomId, "messages"), {
        imageUrl,
        senderId,
        senderName,
        senderPhotoURL,
        timestamp: serverTimestamp(),
      });
    } else {
      // Send to group chat
      await addDoc(collection(db, "messages"), {
        imageUrl,
        senderId,
        senderName,
        senderPhotoURL,
        timestamp: serverTimestamp(),
      });
    }
  } catch (error) {
    console.error("Error sending image message:", error);
    throw error;
  }
};

// Function to download image
export const downloadImage = async (imageUrl: string, filename: string) => {
  try {
    const response = await fetch(imageUrl);
    const blob = await response.blob();
    
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  } catch (error) {
    console.error("Error downloading image:", error);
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

// Function to get all users including admins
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
      
      if (friendIds.length === 0) {
        return [];
      }
      
      // Fetch all friend documents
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
