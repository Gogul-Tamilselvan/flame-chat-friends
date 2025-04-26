
import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { sendTextMessage, sendImageMessage } from "@/lib/chat-service";
import { Image, Send } from "lucide-react";

interface MessageInputProps {
  isPrivate?: boolean;
  receiverId?: string;
}

export default function MessageInput({ isPrivate = false, receiverId }: MessageInputProps) {
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { currentUser, userProfile } = useAuth();

  const handleSendMessage = async () => {
    if (!currentUser || !message.trim()) return;
    
    setSending(true);
    try {
      await sendTextMessage(
        message,
        currentUser.uid,
        userProfile?.username || currentUser.displayName || "Anonymous",
        userProfile?.photoURL || currentUser.photoURL || undefined,
        isPrivate,
        receiverId
      );
      setMessage("");
    } catch (error) {
      console.error("Error sending message:", error);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleFileSelect = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentUser) return;

    const validTypes = ["image/jpeg", "image/png", "image/gif"];
    if (!validTypes.includes(file.type)) {
      alert("Please select a valid image file (JPEG, PNG, or GIF)");
      return;
    }

    // Max file size: 5MB
    if (file.size > 5 * 1024 * 1024) {
      alert("Image must be smaller than 5MB");
      return;
    }

    setSending(true);
    try {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const imageDataUrl = event.target?.result as string;
        await sendImageMessage(
          imageDataUrl,
          currentUser.uid,
          userProfile?.username || currentUser.displayName || "Anonymous",
          userProfile?.photoURL || currentUser.photoURL || undefined,
          isPrivate,
          receiverId
        );
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Error sending image:", error);
    } finally {
      setSending(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  return (
    <div className="p-3 border-t flex items-end gap-2">
      <Button
        variant="ghost"
        size="icon"
        className="rounded-full"
        onClick={handleFileSelect}
        disabled={sending}
      >
        <Image className="h-5 w-5" />
      </Button>
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        accept="image/jpeg,image/png,image/gif"
        onChange={handleFileChange}
      />
      <Textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Type a message..."
        className="min-h-[40px] max-h-[120px] resize-none"
        rows={1}
        disabled={sending}
      />
      <Button
        size="icon"
        className="rounded-full"
        onClick={handleSendMessage}
        disabled={!message.trim() || sending}
      >
        <Send className="h-5 w-5" />
      </Button>
    </div>
  );
}
