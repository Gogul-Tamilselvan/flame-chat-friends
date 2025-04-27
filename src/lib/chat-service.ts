import { db, storage } from './firebase';
import { 
  collection, 
  addDoc, 
  query, 
  where, 
  orderBy, 
  limit, 
  getDocs, 
  onSnapshot, 
  Timestamp,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  arrayUnion,
  arrayRemove,
  serverTimestamp
} from 'firebase/firestore';
import { ref, uploadString, getDownloadURL, deleteObject } from 'firebase/storage';
import { UserProfile } from '@/contexts/AuthContext';

export interface Message {
  id: string;
  text?: string;
  imageUrl?: string;
  imageId?: string; // Unique ID for the image to help with deletion
  senderId: string;
  senderName: string;
  senderPhotoURL?: string;
  timestamp: any;
  isPrivate: boolean;
  receiverId?: string;
}

export interface ChatRoom {
  id: string;
  name: string;
  createdBy: string;
  createdAt: Timestamp;
  type: 'group' | 'private';
  members: string[];
}

// Function to send a text message
export const sendTextMessage = async (
  text: string, 
  senderId: string, 
  senderName: string, 
  senderPhotoURL?: string,
  isPrivate: boolean = false,
  receiverId?: string
) => {
  try {
    const messageData = {
      text,
      senderId,
      senderName,
      senderPhotoURL,
      timestamp: serverTimestamp(),
      isPrivate,
      receiverId: isPrivate ? receiverId : undefined,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000) // 1 hour from now
    };
    
    const messagesRef = collection(db, 'messages');
    const docRef = await addDoc(messagesRef, messageData);
    
    return docRef.id;
  } catch (error) {
    console.error("Error sending message:", error);
    throw error;
  }
};

// Function to send an image message
export const sendImageMessage = async (
  imageDataUrl: string, 
  senderId: string, 
  senderName: string, 
  senderPhotoURL?: string,
  isPrivate: boolean = false,
  receiverId?: string
) => {
  try {
    // Generate a unique ID for the image
    const imageId = `img_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    
    // Upload image to Firebase Storage
    const storageRef = ref(storage, `chat_images/${imageId}`);
    await uploadString(storageRef, imageDataUrl, 'data_url');
    
    // Get the download URL
    const imageUrl = await getDownloadURL(storageRef);
    
    // Create message document in Firestore
    const messageData = {
      imageUrl,
      imageId,
      senderId,
      senderName,
      senderPhotoURL,
      timestamp: serverTimestamp(),
      isPrivate,
      receiverId: isPrivate ? receiverId : undefined,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000) // 1 hour from now
    };
    
    const messagesRef = collection(db, 'messages');
    const docRef = await addDoc(messagesRef, messageData);
    
    return docRef.id;
  } catch (error) {
    console.error("Error sending image:", error);
    throw error;
  }
};

// Function to listen to group messages
export const listenToGroupMessages = (callback: (messages: Message[]) => void) => {
  const messagesRef = collection(db, 'messages');
  const q = query(
    messagesRef,
    where('isPrivate', '==', false),
    orderBy('timestamp', 'desc'),
    limit(100)
  );
  
  return onSnapshot(q, (snapshot) => {
    const messages: Message[] = [];
    snapshot.forEach((doc) => {
      const data = doc.data();
      messages.push({
        id: doc.id,
        text: data.text,
        imageUrl: data.imageUrl,
        imageId: data.imageId,
        senderId: data.senderId,
        senderName: data.senderName,
        senderPhotoURL: data.senderPhotoURL,
        timestamp: data.timestamp,
        isPrivate: data.isPrivate,
        receiverId: data.receiverId
      });
    });
    callback(messages.reverse());
  });
};

// Function to listen to private messages between two users
export const listenToPrivateMessages = (
  userId: string, 
  otherUserId: string, 
  callback: (messages: Message[]) => void
) => {
  const messagesRef = collection(db, 'messages');
  const q = query(
    messagesRef,
    where('isPrivate', '==', true),
    where('senderId', 'in', [userId, otherUserId]),
    where('receiverId', 'in', [userId, otherUserId]),
    orderBy('timestamp', 'desc'),
    limit(100)
  );
  
  return onSnapshot(q, (snapshot) => {
    const messages: Message[] = [];
    snapshot.forEach((doc) => {
      const data = doc.data();
      // Only include messages where user is the sender or receiver
      if ((data.senderId === userId && data.receiverId === otherUserId) || 
          (data.senderId === otherUserId && data.receiverId === userId)) {
        messages.push({
          id: doc.id,
          text: data.text,
          imageUrl: data.imageUrl,
          imageId: data.imageId,
          senderId: data.senderId,
          senderName: data.senderName,
          senderPhotoURL: data.senderPhotoURL,
          timestamp: data.timestamp,
          isPrivate: data.isPrivate,
          receiverId: data.receiverId
        });
      }
    });
    callback(messages.reverse());
  });
};

// Function to download an image
export const downloadImage = async (imageUrl: string, imageName: string) => {
  try {
    const response = await fetch(imageUrl);
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = imageName || 'chat-image.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  } catch (error) {
    console.error("Error downloading image:", error);
    throw error;
  }
};

// Function to send a friend request
export const sendFriendRequest = async (senderId: string, recipientId: string) => {
  try {
    const recipientRef = doc(db, 'users', recipientId);
    await updateDoc(recipientRef, {
      friendRequests: arrayUnion(senderId)
    });
    return true;
  } catch (error) {
    console.error("Error sending friend request:", error);
    throw error;
  }
};

// Function to accept a friend request
export const acceptFriendRequest = async (currentUserId: string, requesterId: string) => {
  try {
    // Update current user's document
    const currentUserRef = doc(db, 'users', currentUserId);
    await updateDoc(currentUserRef, {
      friends: arrayUnion(requesterId),
      friendRequests: arrayRemove(requesterId)
    });
    
    // Update requester's document
    const requesterRef = doc(db, 'users', requesterId);
    await updateDoc(requesterRef, {
      friends: arrayUnion(currentUserId)
    });
    
    return true;
  } catch (error) {
    console.error("Error accepting friend request:", error);
    throw error;
  }
};

// Function to decline a friend request
export const declineFriendRequest = async (currentUserId: string, requesterId: string) => {
  try {
    const currentUserRef = doc(db, 'users', currentUserId);
    await updateDoc(currentUserRef, {
      friendRequests: arrayRemove(requesterId)
    });
    return true;
  } catch (error) {
    console.error("Error declining friend request:", error);
    throw error;
  }
};

// Function to get a user profile by ID
export const getUserProfile = async (userId: string): Promise<UserProfile | null> => {
  try {
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);
    
    if (userSnap.exists()) {
      const userData = userSnap.data();
      return {
        uid: userId,
        username: userData.username,
        email: userData.email,
        age: userData.age,
        gender: userData.gender,
        about: userData.about,
        photoURL: userData.photoURL,
        isAdmin: userData.isAdmin,
        friends: userData.friends || [],
        friendRequests: userData.friendRequests || []
      };
    }
    return null;
  } catch (error) {
    console.error("Error getting user profile:", error);
    throw error;
  }
};

// Function to create a private chat room between two users
export const createPrivateChat = async (userId1: string, userId2: string) => {
  try {
    // Check if a private chat already exists between these users
    const chatsRef = collection(db, 'chatRooms');
    const q = query(
      chatsRef,
      where('type', '==', 'private'),
      where('members', 'array-contains', userId1)
    );
    
    const querySnapshot = await getDocs(q);
    let existingChatId: string | null = null;
    
    querySnapshot.forEach((doc) => {
      const chatData = doc.data();
      if (chatData.members.includes(userId2)) {
        existingChatId = doc.id;
      }
    });
    
    // If a chat already exists, return its ID
    if (existingChatId) {
      return existingChatId;
    }
    
    // Otherwise, create a new private chat room
    const newChatRoom = {
      type: 'private',
      members: [userId1, userId2],
      createdBy: userId1,
      createdAt: serverTimestamp(),
      lastMessage: null,
      lastActivity: serverTimestamp()
    };
    
    const docRef = await addDoc(chatsRef, newChatRoom);
    return docRef.id;
  } catch (error) {
    console.error("Error creating private chat:", error);
    throw error;
  }
};

// Function to get all active users
export const getActiveUsers = async (): Promise<UserProfile[]> => {
  try {
    const usersRef = collection(db, 'users');
    const querySnapshot = await getDocs(usersRef);
    
    const users: UserProfile[] = [];
    querySnapshot.forEach((doc) => {
      const userData = doc.data();
      users.push({
        uid: doc.id,
        username: userData.username,
        email: userData.email,
        age: userData.age,
        gender: userData.gender,
        about: userData.about,
        photoURL: userData.photoURL,
        isAdmin: userData.isAdmin || false,
        friends: userData.friends || [],
        friendRequests: userData.friendRequests || []
      });
    });
    
    return users;
  } catch (error) {
    console.error("Error getting active users:", error);
    throw error;
  }
};

export const createChatRoom = async (roomName: string, createdBy: string) => {
  try {
    const chatRoomsRef = collection(db, 'chatRooms');
    const newChatRoom = {
      name: roomName,
      type: 'group',
      createdBy,
      createdAt: serverTimestamp(),
      members: [createdBy],
      lastMessage: null,
      lastActivity: serverTimestamp()
    };
    
    const docRef = await addDoc(chatRoomsRef, newChatRoom);
    return docRef.id;
  } catch (error) {
    console.error("Error creating chat room:", error);
    throw error;
  }
};

export const getAllChatRooms = async () => {
  try {
    const chatRoomsRef = collection(db, 'chatRooms');
    const querySnapshot = await getDocs(chatRoomsRef);
    
    const rooms: any[] = [];
    querySnapshot.forEach((doc) => {
      rooms.push({
        id: doc.id,
        ...doc.data()
      });
    });
    
    return rooms;
  } catch (error) {
    console.error("Error getting chat rooms:", error);
    throw error;
  }
};

export const getFriendsList = async (userId: string) => {
  try {
    const userRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userRef);
    
    if (!userDoc.exists()) return [];
    
    const userData = userDoc.data();
    const friendIds = userData.friends || [];
    
    const friendProfiles = await Promise.all(
      friendIds.map((friendId: string) => getUserProfile(friendId))
    );
    
    return friendProfiles.filter((profile): profile is UserProfile => profile !== null);
  } catch (error) {
    console.error("Error getting friends list:", error);
    throw error;
  }
};
