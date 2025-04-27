
import { db, storage } from "@/lib/firebase";
import { Message } from "../types/chat";
import { 
  collection, 
  query, 
  orderBy, 
  limit, 
  onSnapshot,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";
import { ref, uploadString, getDownloadURL } from "firebase/storage";

const MESSAGES_LIMIT = 50;

export const listenToGroupMessages = (callback: (messages: Message[]) => void) => {
  const messagesRef = collection(db, "messages");
  const q = query(messagesRef, orderBy("timestamp"), limit(MESSAGES_LIMIT));

  return onSnapshot(q, (querySnapshot) => {
    const messages: Message[] = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as Message[];
    callback(messages);
  });
};

export const listenToPrivateMessages = (
  userUid: string,
  otherUserUid: string,
  callback: (messages: Message[]) => void
) => {
  const chatRoomId = userUid < otherUserUid 
    ? `${userUid}_${otherUserUid}` 
    : `${otherUserUid}_${userUid}`;

  const messagesRef = collection(db, "privateChats", chatRoomId, "messages");
  const q = query(messagesRef, orderBy("timestamp"), limit(MESSAGES_LIMIT));

  return onSnapshot(q, (querySnapshot) => {
    const messages: Message[] = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as Message[];
    callback(messages);
  });
};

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
      const chatRoomId = senderId < receiverId 
        ? `${senderId}_${receiverId}` 
        : `${receiverId}_${senderId}`;
      
      await addDoc(collection(db, "privateChats", chatRoomId, "messages"), {
        text,
        senderId,
        senderName,
        senderPhotoURL,
        timestamp: serverTimestamp(),
      });
    } else {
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
    const imageRef = ref(storage, `chat-images/${Date.now()}`);
    await uploadString(imageRef, imageDataUrl, 'data_url');
    const imageUrl = await getDownloadURL(imageRef);
    
    if (isPrivate && receiverId) {
      const chatRoomId = senderId < receiverId 
        ? `${senderId}_${receiverId}` 
        : `${receiverId}_${senderId}`;
      
      await addDoc(collection(db, "privateChats", chatRoomId, "messages"), {
        imageUrl,
        senderId,
        senderName,
        senderPhotoURL,
        timestamp: serverTimestamp(),
      });
    } else {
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
