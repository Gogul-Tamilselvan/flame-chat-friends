
import { useState, useEffect, useRef } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import ChatMessage from "@/components/chat/ChatMessage";
import MessageInput from "@/components/chat/MessageInput";
import UserProfileModal from "@/components/chat/UserProfileModal";
import { Message } from "@/lib/types/chat";
import { 
  listenToGroupMessages, 
  listenToPrivateMessages, 
  getActiveUsers, 
  getUserProfile 
} from "@/lib/services";
import { UserProfile as UserProfileType } from "@/contexts/AuthContext";
import { LogOut, Bell } from "lucide-react";

export default function Chat() {
  const { currentUser, userProfile, logout, isAdmin } = useAuth();
  const [groupMessages, setGroupMessages] = useState<Message[]>([]);
  const [privateMessages, setPrivateMessages] = useState<Message[]>([]);
  const [activeTab, setActiveTab] = useState<string>("group");
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [showUserProfile, setShowUserProfile] = useState(false);
  const [privateChatUser, setPrivateChatUser] = useState<UserProfileType | null>(null);
  const [activeUsers, setActiveUsers] = useState<UserProfileType[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const navigate = useNavigate();
  
  // Moving conditional returns after all hooks have been initialized
  // to prevent React hook errors
  
  useEffect(() => {
    // Only run if user is logged in
    if (!currentUser) return;
    
    // Listen to group messages
    const unsubscribeGroup = listenToGroupMessages((messages) => {
      setGroupMessages(messages);
    });
    
    // Get active users
    const fetchActiveUsers = async () => {
      try {
        const users = await getActiveUsers();
        // Filter out current user
        if (currentUser) {
          setActiveUsers(users.filter(user => user.uid !== currentUser.uid));
        }
      } catch (error) {
        console.error("Error fetching active users:", error);
      }
    };
    
    fetchActiveUsers();
    
    return () => {
      unsubscribeGroup();
    };
  }, [currentUser]);
  
  // Set up private chat listener when a user is selected
  useEffect(() => {
    if (!currentUser || !privateChatUser) return;
    
    const unsubscribePrivate = listenToPrivateMessages(
      currentUser.uid,
      privateChatUser.uid,
      (messages) => {
        setPrivateMessages(messages);
      }
    );
    
    return () => {
      unsubscribePrivate();
    };
  }, [currentUser, privateChatUser]);
  
  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    scrollToBottom();
  }, [groupMessages, privateMessages, activeTab]);
  
  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  };
  
  const handleUserClick = (userId: string) => {
    setSelectedUserId(userId);
    setShowUserProfile(true);
  };
  
  const handleStartPrivateChat = async (userId: string) => {
    try {
      const user = await getUserProfile(userId);
      if (user) {
        setPrivateChatUser(user);
        setActiveTab("private");
      } else {
        toast({
          title: "Error",
          description: "User not found for private chat",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error fetching user for private chat:", error);
      toast({
        title: "Error",
        description: "Could not start private chat",
        variant: "destructive",
      });
    }
  };
  
  const handleClosePrivateChat = () => {
    setPrivateMessages([]);
    setPrivateChatUser(null);
    setActiveTab("group");
  };
  
  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Error logging out:", error);
      toast({
        title: "Error",
        description: "Could not log out",
        variant: "destructive",
      });
    }
  };

  // Add new function to handle profile click
  const handleProfileClick = () => {
    if (currentUser) {
      navigate(`/profile/${currentUser.uid}`);
    }
  };
  
  // Handle admin dashboard navigation
  const handleAdminClick = () => {
    navigate('/admin');
  };
  
  // Redirect if user is not logged in or doesn't have a profile
  if (!currentUser) {
    return <Navigate to="/" replace />;
  }
  
  if (!userProfile?.username) {
    return <Navigate to="/profile-setup" replace />;
  }
  
  // Count unread friend requests
  const friendRequestCount = userProfile?.friendRequests?.length || 0;
  
  return (
    <div className="flex h-screen flex-col">
      <header className="border-b bg-card">
        <div className="container px-4 py-3 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-primary">FlameChat</h1>
          </div>
          
          <div className="flex items-center gap-3">
            {isAdmin && (
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleAdminClick}
              >
                Admin Dashboard
              </Button>
            )}
            
            {friendRequestCount > 0 && (
              <div className="relative">
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => toast({
                    title: "Friend Requests",
                    description: "Click on a user's profile to respond to friend requests",
                  })}
                >
                  <Bell className="h-5 w-5" />
                  <Badge className="absolute -top-1 -right-1 p-1 min-w-[18px] min-h-[18px] flex items-center justify-center">
                    {friendRequestCount}
                  </Badge>
                </Button>
              </div>
            )}
            
            <div className="flex items-center gap-2">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleProfileClick}
              >
                <Avatar className="h-8 w-8 border-2 border-primary">
                  <AvatarImage src={userProfile?.photoURL || ""} />
                  <AvatarFallback>
                    {userProfile?.username?.charAt(0).toUpperCase() || "U"}
                  </AvatarFallback>
                </Avatar>
                <span className="font-medium truncate max-w-[100px] hidden sm:block">
                  {userProfile?.username}
                </span>
              </Button>
            </div>
            
            <Button variant="ghost" size="icon" onClick={handleLogout}>
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>
      
      {/* Main content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Users sidebar */}
        <aside className="w-64 border-r bg-sidebar hidden md:block">
          <div className="p-3">
            <h2 className="font-semibold text-lg mb-2">Active Users</h2>
            <ScrollArea className="h-[calc(100vh-120px)]">
              {activeUsers.map((user) => (
                <div
                  key={user.uid}
                  className="flex items-center gap-2 p-2 rounded-md hover:bg-sidebar-accent cursor-pointer"
                  onClick={() => handleUserClick(user.uid)}
                >
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user.photoURL || ""} />
                    <AvatarFallback>
                      {user.username?.charAt(0).toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="truncate">
                    <div className="flex items-center gap-1">
                      <span className="font-medium text-sm">{user.username}</span>
                      {userProfile?.friendRequests?.includes(user.uid) && (
                        <Bell className="h-3 w-3 text-primary" />
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </ScrollArea>
          </div>
        </aside>
        
        {/* Chat area */}
        <div className="flex-1 flex flex-col">
          {/* Chat tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
            <div className="px-4 pt-2">
              <TabsList className="grid w-full">
                <TabsTrigger value="group">Group Chat</TabsTrigger>
                {privateChatUser && (
                  <TabsTrigger value="private">
                    Chat with {privateChatUser.username}
                  </TabsTrigger>
                )}
              </TabsList>
            </div>
            
            {/* Group chat content */}
            <TabsContent value="group" className="flex-1 flex flex-col m-0 p-0 data-[state=active]:flex-1">
              <ScrollArea className="flex-1 p-4">
                {groupMessages.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-muted-foreground">
                    No messages yet. Start the conversation!
                  </div>
                ) : (
                  <div>
                    {groupMessages.map((msg) => (
                      <ChatMessage
                        key={msg.id}
                        message={msg}
                        onUserClick={handleUserClick}
                      />
                    ))}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </ScrollArea>
              <Separator />
              <MessageInput />
            </TabsContent>
            
            {/* Private chat content */}
            {privateChatUser && (
              <TabsContent value="private" className="flex-1 flex flex-col m-0 p-0 data-[state=active]:flex-1">
                <div className="p-2 border-b flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Avatar className="h-7 w-7">
                      <AvatarImage src={privateChatUser.photoURL || ""} />
                      <AvatarFallback>
                        {privateChatUser.username?.charAt(0).toUpperCase() || "U"}
                      </AvatarFallback>
                    </Avatar>
                    <span className="font-medium">{privateChatUser.username}</span>
                  </div>
                  <Button variant="ghost" size="sm" onClick={handleClosePrivateChat}>
                    Close Chat
                  </Button>
                </div>
                <ScrollArea className="flex-1 p-4">
                  {privateMessages.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-muted-foreground">
                      No messages yet. Start the conversation!
                    </div>
                  ) : (
                    <div>
                      {privateMessages.map((msg) => (
                        <ChatMessage
                          key={msg.id}
                          message={msg}
                          onUserClick={handleUserClick}
                        />
                      ))}
                      <div ref={messagesEndRef} />
                    </div>
                  )}
                </ScrollArea>
                <Separator />
                <MessageInput 
                  isPrivate={true} 
                  receiverId={privateChatUser.uid} 
                />
              </TabsContent>
            )}
          </Tabs>
        </div>
      </div>
      
      {/* User profile modal */}
      <UserProfileModal
        userId={selectedUserId}
        isOpen={showUserProfile}
        onClose={() => setShowUserProfile(false)}
        onStartPrivateChat={handleStartPrivateChat}
      />
    </div>
  );
}
