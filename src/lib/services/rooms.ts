import { db } from "@/lib/firebase";
import { ChatRoom } from "../types/chat";
import {
  collection,
  getDocs,
  addDoc,
  serverTimestamp,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  deleteDoc,
  arrayUnion,
  arrayRemove,
} from "firebase/firestore";

// Get all chat rooms
export const getAllChatRooms = async (): Promise<ChatRoom[]> => {
  try {
    const chatRoomsRef = collection(db, "chatRooms");
    const querySnapshot = await getDocs(chatRoomsRef);

    const chatRooms: ChatRoom[] = querySnapshot.docs.map(docSnap => ({
      id: docSnap.id,
      name: docSnap.data().name,
      createdBy: docSnap.data().createdBy || null,
      createdAt: docSnap.data().createdAt || null,
      users: docSnap.data().users || [],
    }));

    return chatRooms;
  } catch (error) {
    console.error("Error getting chat rooms:", error);
    throw error;
  }
};

// Create new chat room
export const createChatRoom = async (roomName: string, creator: { uid: string, username: string, email: string }) => {
  try {
    await addDoc(collection(db, "chatRooms"), {
      name: roomName,
      createdAt: serverTimestamp(),
      createdBy: creator,
      users: [],
    });
  } catch (error) {
    console.error("Error creating chat room:", error);
    throw error;
  }
};

// Set default group ID
export const setDefaultGroup = async (groupId: string) => {
  try {
    await setDoc(doc(db, "settings", "defaultGroup"), {
      defaultGroupId: groupId,
    });
  } catch (error) {
    console.error("Error setting default group:", error);
    throw error;
  }
};

// Get default group ID
export const getDefaultGroup = async (): Promise<string | null> => {
  try {
    const settingsDoc = await getDoc(doc(db, "settings", "defaultGroup"));
    if (settingsDoc.exists()) {
      return settingsDoc.data().defaultGroupId;
    }
    return null;
  } catch (error) {
    console.error("Error getting default group:", error);
    throw error;
  }
};

// Add a user to a chat room
export const addUserToRoom = async (roomId: string, user: { uid: string; username: string; email: string }) => {
  try {
    const roomRef = doc(db, "chatRooms", roomId);
    await updateDoc(roomRef, {
      users: arrayUnion(user),
    });
  } catch (error) {
    console.error("Error adding user to room:", error);
    throw error;
  }
};

// Remove a user from a chat room
export const removeUserFromRoom = async (roomId: string, user: { uid: string; username: string; email: string }) => {
  try {
    const roomRef = doc(db, "chatRooms", roomId);
    await updateDoc(roomRef, {
      users: arrayRemove(user),
    });
  } catch (error) {
    console.error("Error removing user from room:", error);
    throw error;
  }
};

// Delete a chat room
export const deleteRoom = async (roomId: string) => {
  try {
    await deleteDoc(doc(db, "chatRooms", roomId));
  } catch (error) {
    console.error("Error deleting room:", error);
    throw error;
  }
};
