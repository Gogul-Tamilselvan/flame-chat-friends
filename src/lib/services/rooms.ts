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

// Add user to room
export const addUserToRoom = async (roomId: string, user: any) => {
  try {
    await updateDoc(doc(db, "chatRooms", roomId), {
      users: arrayUnion(user),
    });
  } catch (error) {
    console.error("Error adding user to room:", error);
    throw error;
  }
};

// Remove user from room
export const removeUserFromRoom = async (roomId: string, user: any) => {
  try {
    await updateDoc(doc(db, "chatRooms", roomId), {
      users: arrayRemove(user),
    });
  } catch (error) {
    console.error("Error removing user from room:", error);
    throw error;
  }
};

// Delete chat room
export const deleteRoom = async (roomId: string) => {
  try {
    await deleteDoc(doc(db, "chatRooms", roomId));
  } catch (error) {
    console.error("Error deleting room:", error);
    throw error;
  }
};
