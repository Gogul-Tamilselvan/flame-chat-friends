
import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { Message } from "@/lib/types/chat";
import { downloadImage } from "@/lib/services";
import { formatDistanceToNow } from "date-fns";
import { Download } from "lucide-react";

interface ChatMessageProps {
  message: Message;
  onUserClick: (userId: string) => void;
}

export default function ChatMessage({ message, onUserClick }: ChatMessageProps) {
  const { currentUser } = useAuth();
  const [showImageControls, setShowImageControls] = useState(false);
  
  const isCurrentUser = currentUser?.uid === message.senderId;
  const formattedTime = message.timestamp ? formatDistanceToNow(message.timestamp.toDate(), { addSuffix: true }) : 'Just now';
  
  const handleImageDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (message.imageUrl) {
      const imageName = `chat-image-${Date.now()}.jpg`;
      downloadImage(message.imageUrl, imageName);
    }
  };
  
  const handleUserClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isCurrentUser) {
      onUserClick(message.senderId);
    }
  };
  
  return (
    <div className={cn(
      "flex mb-4",
      isCurrentUser ? "justify-end" : "justify-start"
    )}>
      <div className={cn(
        "flex max-w-[80%] space-x-2",
        isCurrentUser && "flex-row-reverse space-x-reverse"
      )}>
        <div className="flex-shrink-0" onClick={handleUserClick}>
          <Avatar className="cursor-pointer hover:ring-2 hover:ring-primary/50">
            <AvatarImage src={message.senderPhotoURL} />
            <AvatarFallback>
              {message.senderName ? message.senderName.charAt(0).toUpperCase() : "U"}
            </AvatarFallback>
          </Avatar>
        </div>
        
        <div className="flex flex-col">
          <div className="flex items-center space-x-2 mb-1">
            <span 
              className={cn(
                "text-sm font-medium cursor-pointer hover:underline",
                isCurrentUser ? "text-right" : "text-left"
              )}
              onClick={handleUserClick}
            >
              {isCurrentUser ? "You" : message.senderName}
            </span>
            <span className="text-xs text-muted-foreground">{formattedTime}</span>
          </div>
          
          <div 
            className={cn(
              "px-4 py-2 rounded-lg",
              isCurrentUser ? "chat-bubble-user" : "chat-bubble-other"
            )}
          >
            {message.text && <p className="break-words">{message.text}</p>}
            
            {message.imageUrl && (
              <div 
                className="relative"
                onMouseEnter={() => setShowImageControls(true)}
                onMouseLeave={() => setShowImageControls(false)}
              >
                <img 
                  src={message.imageUrl} 
                  alt="Chat image" 
                  className="chat-image mt-2"
                />
                
                {showImageControls && (
                  <div className="absolute top-2 right-2">
                    <Button 
                      size="icon" 
                      variant="secondary" 
                      className="h-8 w-8 rounded-full opacity-90 hover:opacity-100"
                      onClick={handleImageDownload}
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
