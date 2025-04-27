import { db, storage } from "@/lib/firebase";
import { Message } from "../types/chat";
import { 
  ref, 
  push, 
  set, 
  onValue, 
  off, 
  query, 
  orderByChild, 
  limitToLast,
  serverTimestamp 
} from "firebase/database";
import { ref as storageRef, uploadString, getDownloadURL } from "firebase/storage";

const MESSAGES_LIMIT = 50;

/**
 * Helper function to transform Firebase Realtime Database snapshot to Message array
 */
const snapshotToMessages = (snapshot: any): Message[] => {
  if (!snapshot.exists()) return [];
  
  return Object.entries(snapshot.val()).map(([id, value]) => ({
    id,
    ...(value as Omit<Message, 'id'>)
  }));
};

/**
 * Listen to group messages with pagination and ordering
 */
export const listenToGroupMessages = (
  callback: (messages: Message[]) => void,
  onError?: (error: Error) => void
) => {
  const messagesQuery = query(
    ref(db, "messages"),
    orderByChild("timestamp"),
    limitToLast(MESSAGES_LIMIT)
  );

  const handleData = (snapshot: any) => {
    try {
      const messages = snapshotToMessages(snapshot);
      callback(messages);
    } catch (error) {
      onError?.(error as Error);
    }
  };

  const unsubscribe = onValue(
    messagesQuery,
    handleData,
    (error) => onError?.(error)
  );

  return () => off(messagesQuery, 'value', unsubscribe);
};

/**
 * Listen to private messages between two users
 */
export const listenToPrivateMessages = (
  userUid: string,
  otherUserUid: string,
  callback: (messages: Message[]) => void,
  onError?: (error: Error) => void
) => {
  const chatRoomId = getChatRoomId(userUid, otherUserUid);
  const messagesQuery = query(
    ref(db, `privateChats/${chatRoomId}/messages`),
    orderByChild("timestamp"),
    limitToLast(MESSAGES_LIMIT)
  );

  const handleData = (snapshot: any) => {
    try {
      const messages = snapshotToMessages(snapshot);
      callback(messages);
    } catch (error) {
      onError?.(error as Error);
    }
  };

  const unsubscribe = onValue(
    messagesQuery,
    handleData,
    (error) => onError?.(error)
  );

  return () => off(messagesQuery, 'value', unsubscribe);
};

/**
 * Send a text message to group or private chat
 */
export const sendTextMessage = async (
  text: string,
  senderId: string,
  senderName: string,
  senderPhotoURL?: string | null,
  isPrivate: boolean = false,
  receiverId?: string
): Promise<string> => {
  try {
    const messageData = {
      text,
      senderId,
      senderName,
      senderPhotoURL: senderPhotoURL || null,
      timestamp: serverTimestamp()
    };

    let messageRef;
    
    if (isPrivate && receiverId) {
      const chatRoomId = getChatRoomId(senderId, receiverId);
      messageRef = push(ref(db, `privateChats/${chatRoomId}/messages`));
    } else {
      messageRef = push(ref(db, "messages"));
    }

    await set(messageRef, messageData);
    return messageRef.key as string;
  } catch (error) {
    console.error("Error sending text message:", error);
    throw new Error("Failed to send text message");
  }
};

/**
 * Send an image message to group or private chat
 */
export const sendImageMessage = async (
  imageDataUrl: string,
  senderId: string,
  senderName: string,
  senderPhotoURL?: string | null,
  isPrivate: boolean = false,
  receiverId?: string
): Promise<{messageId: string, imageUrl: string}> => {
  try {
    // Upload image to Firebase Storage
    const imagePath = `chat-images/${Date.now()}-${senderId}`;
    const imageRef = storageRef(storage, imagePath);
    await uploadString(imageRef, imageDataUrl, "data_url");
    const imageUrl = await getDownloadURL(imageRef);

    // Prepare message data
    const messageData = {
      imageUrl,
      senderId,
      senderName,
      senderPhotoURL: senderPhotoURL || null,
      timestamp: serverTimestamp()
    };

    let messageRef;
    
    if (isPrivate && receiverId) {
      const chatRoomId = getChatRoomId(senderId, receiverId);
      messageRef = push(ref(db, `privateChats/${chatRoomId}/messages`));
    } else {
      messageRef = push(ref(db, "messages"));
    }

    await set(messageRef, messageData);
    
    return {
      messageId: messageRef.key as string,
      imageUrl
    };
  } catch (error) {
    console.error("Error sending image message:", error);
    throw new Error("Failed to send image message");
  }
};

/**
 * Helper to generate consistent chat room IDs for private chats
 */
const getChatRoomId = (user1: string, user2: string): string => {
  return user1 < user2 ? `${user1}_${user2}` : `${user2}_${user1}`;
};

/**
 * Download an image message
 */
export const downloadImage = async (imageUrl: string, filename: string): Promise<void> => {
  try {
    const response = await fetch(imageUrl);
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename || "download";
    anchor.style.display = "none";
    
    document.body.appendChild(anchor);
    anchor.click();
    
    // Cleanup
    setTimeout(() => {
      window.URL.revokeObjectURL(url);
      document.body.removeChild(anchor);
    }, 100);
  } catch (error) {
    console.error("Error downloading image:", error);
    throw new Error("Failed to download image");
  }
};
