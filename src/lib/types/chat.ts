
import { Timestamp } from "firebase/firestore";

export interface Message {
  id: string;
  text?: string;
  imageUrl?: string;
  senderId: string;
  senderName?: string;
  senderPhotoURL?: string | null;
  timestamp?: Timestamp;
}

export interface ChatRoom {
  id: string;
  name: string;
}

export interface DefaultGroupSettings {
  defaultGroupId: string;
}
