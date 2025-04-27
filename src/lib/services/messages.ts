import { db, storage } from "@/lib/firebase";
import { Message } from "../types/chat";
import { getDatabase, ref, set, push, child, serverTimestamp } from "firebase/database";
import { ref as storageRef, uploadString, getDownloadURL } from "firebase/storage";

const MESSAGES_LIMIT = 50;

// Listen to group messages
export const listenToGroupMessages = (callback: (messages: Message[]) => void) => {
  const messagesRef = ref(getDatabase(), "messages");
  
  // Realtime Database doesn't support the same queries as Firestore, so this part is simplified.
  // You might need to handle this on the client side (e.g., by limiting the number of messages).

  // You can use the Firebase SDK to listen for value changes.
  return onValue(messagesRef, (snapshot) => {
    const messagesData = snapshot.val();
    const messages: Message[] = messagesData
      ? Object.keys(messagesData).map((key) => ({
          id: key,
          ...messagesData[key],
        }))
      : [];
    callback(messages);
  });
};

// Listen to private messages
export const listenToPrivateMessages = (
  userUid: string,
  otherUserUid: string,
  callback: (messages: Message[]) => void
) => {
  const chatRoomId = userUid < otherUserUid
    ? `${userUid}_${otherUserUid}`
    : `${otherUserUid}_${userUid}`;

  const messagesRef = ref(getDatabase(), `privateChats/${chatRoomId}/messages`);

  return onValue(messagesRef, (snapshot) => {
    const messagesData = snapshot.val();
    const messages: Message[] = messagesData
      ? Object.keys(messagesData).map((key) => ({
          id: key,
          ...messagesData[key],
        }))
      : [];
    callback(messages);
  });
};

// Send a text message
export const sendTextMessage = async (
  text: string,
  senderId: string,
  senderName: string,
  senderPhotoURL?: string | null,
  isPrivate: boolean = false,
  receiverId?: string
): Promise<void> => {
  try {
    if (isPrivate && receiverId) {
      const chatRoomId = senderId < receiverId
        ? `${senderId}_${receiverId}`
        : `${receiverId}_${senderId}`;
      
      const newMessageRef = push(ref(getDatabase(), `privateChats/${chatRoomId}/messages`));
      await set(newMessageRef, {
        text,
        senderId,
        senderName,
        senderPhotoURL,
        timestamp: serverTimestamp(),
      });
    } else {
      const newMessageRef = push(ref(getDatabase(), "messages"));
      await set(newMessageRef, {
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

// Send an image message
export const sendImageMessage = async (
  imageDataUrl: string,
  senderId: string,
  senderName: string,
  senderPhotoURL?: string | null,
  isPrivate: boolean = false,
  receiverId?: string
): Promise<void> => {
  try {
    const imageRef = storageRef(storage, `chat-images/${Date.now()}`);
    await uploadString(imageRef, imageDataUrl, "data_url");
    const imageUrl = await getDownloadURL(imageRef);

    if (isPrivate && receiverId) {
      const chatRoomId = senderId < receiverId
        ? `${senderId}_${receiverId}`
        : `${receiverId}_${senderId}`;

      const newMessageRef = push(ref(getDatabase(), `privateChats/${chatRoomId}/messages`));
      await set(newMessageRef, {
        imageUrl,
        senderId,
        senderName,
        senderPhotoURL,
        timestamp: serverTimestamp(),
      });
    } else {
      const newMessageRef = push(ref(getDatabase(), "messages"));
      await set(newMessageRef, {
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

// Download an image message
export const downloadImage = async (
  imageUrl: string,
  filename: string
): Promise<void> => {
  try {
    const response = await fetch(imageUrl);
    const blob = await response.blob();

    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.style.display = "none";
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
