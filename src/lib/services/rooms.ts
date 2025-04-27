import { db } from "@/lib/firebase";
import { ChatRoom } from "../types/chat";
import { 
  collection, 
  getDocs,
  addDoc,
  serverTimestamp,
  doc,
  setDoc,
  getDoc
} from "firebase/firestore";

export const getAllChatRooms = async (): Promise<ChatRoom[]> => {
  try {
    const chatRoomsRef = collection(db, "chatRooms");
    const querySnapshot = await getDocs(chatRoomsRef);
    
    const chatRooms: ChatRoom[] = querySnapshot.docs.map(doc => ({
      id: doc.id,
      name: doc.data().name,
      createdBy: doc.data().createdBy,
    }));
    
    return chatRooms;
  } catch (error) {
    console.error("Error getting chat rooms:", error);
    throw error;
  }
};

export const createChatRoom = async (roomName: string, createdBy: { uid: string; username: string; email: string }) => {
  try {
    await addDoc(collection(db, "chatRooms"), {
      name: roomName,
      createdBy: {
        uid: createdBy.uid,
        username: createdBy.username,
        email: createdBy.email,
      },
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.error("Error creating chat room:", error);
    throw error;
  }
};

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
