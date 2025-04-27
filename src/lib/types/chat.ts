import { db } from "@/lib/firebase";
import { collection, addDoc, serverTimestamp, query, onSnapshot, orderBy } from "firebase/firestore";

export const sendGroupMessage = async (roomId: string, messageData: any) => {
  const messagesRef = collection(db, "groupMessages", roomId, "messages");
  await addDoc(messagesRef, {
    ...messageData,
    createdAt: serverTimestamp(),
  });
};

export const sendPrivateMessage = async (chatId: string, messageData: any) => {
  const privateMessagesRef = collection(db, "privateMessages", chatId, "messages");
  await addDoc(privateMessagesRef, {
    ...messageData,
    createdAt: serverTimestamp(),
  });
};

export const listenToGroupMessages = (roomId: string, callback: (messages: any[]) => void) => {
  const q = query(
    collection(db, "groupMessages", roomId, "messages"),
    orderBy("createdAt", "asc")
  );

  return onSnapshot(q, (snapshot) => {
    const messages = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    callback(messages);
  });
};

export const listenToPrivateMessages = (chatId: string, callback: (messages: any[]) => void) => {
  const q = query(
    collection(db, "privateMessages", chatId, "messages"),
    orderBy("createdAt", "asc")
  );

  return onSnapshot(q, (snapshot) => {
    const messages = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    callback(messages);
  });
};
