
import { useState, useEffect } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import { getUserProfile, sendFriendRequest, acceptFriendRequest, declineFriendRequest } from "@/lib/chat-service";
import { UserProfile } from "@/contexts/AuthContext";
import { Badge } from "@/components/ui/badge";
import { Mail, MessageCircle, UserPlus, Check, X } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

interface UserProfileModalProps {
  userId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onStartPrivateChat: (userId: string) => void;
}

export default function UserProfileModal({ userId, isOpen, onClose, onStartPrivateChat }: UserProfileModalProps) {
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [requestSent, setRequestSent] = useState(false);
  const [isFriend, setIsFriend] = useState(false);
  const [hasSentRequest, setHasSentRequest] = useState(false);
  const { currentUser, userProfile: currentUserProfile } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    const fetchUserProfile = async () => {
      if (!userId) return;
      
      setLoading(true);
      try {
        const profile = await getUserProfile(userId);
        setUserProfile(profile);
        
        // Check if this user is already a friend
        if (currentUserProfile && profile) {
          setIsFriend(currentUserProfile.friends?.includes(profile.uid) || false);
          setHasSentRequest(profile.friendRequests?.includes(currentUserProfile.uid) || false);
        }
      } catch (error) {
        console.error("Error fetching user profile:", error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchUserProfile();
  }, [userId, currentUserProfile]);

  const handleSendFriendRequest = async () => {
    if (!currentUser || !userProfile) return;
    
    try {
      await sendFriendRequest(currentUser.uid, userProfile.uid);
      setRequestSent(true);
      toast({
        title: "Friend request sent",
        description: `Friend request sent to ${userProfile.username}`,
      });
    } catch (error) {
      console.error("Error sending friend request:", error);
      toast({
        title: "Error",
        description: "Failed to send friend request",
        variant: "destructive",
      });
    }
  };

  const handleAcceptFriendRequest = async () => {
    if (!currentUser || !userProfile) return;
    
    try {
      await acceptFriendRequest(currentUser.uid, userProfile.uid);
      setIsFriend(true);
      setHasSentRequest(false); // Clear the request status
      toast({
        title: "Friend request accepted",
        description: `You are now friends with ${userProfile.username}`,
      });
      
      // Refresh the user profile to get updated friend status
      const updatedProfile = await getUserProfile(userProfile.uid);
      setUserProfile(updatedProfile);
    } catch (error) {
      console.error("Error accepting friend request:", error);
      toast({
        title: "Error",
        description: "Failed to accept friend request",
        variant: "destructive",
      });
    }
  };

  const handleDeclineFriendRequest = async () => {
    if (!currentUser || !userProfile) return;
    
    try {
      await declineFriendRequest(currentUser.uid, userProfile.uid);
      toast({
        title: "Friend request declined",
        description: "Friend request has been declined",
      });
      onClose();
    } catch (error) {
      console.error("Error declining friend request:", error);
      toast({
        title: "Error",
        description: "Failed to decline friend request",
        variant: "destructive",
      });
    }
  };

  const handleStartChat = () => {
    if (!userProfile) return;
    onStartPrivateChat(userProfile.uid);
    onClose();
  };

  const hasReceivedRequest = currentUserProfile?.friendRequests?.includes(userId || "") || false;

  return (
    <Dialog open={isOpen} onOpenChange={() => onClose()}>
      <DialogContent className="sm:max-w-md">
        {loading ? (
          <div className="flex justify-center items-center py-8">
            <div className="animate-pulse-light">Loading profile...</div>
          </div>
        ) : userProfile ? (
          <>
            <DialogHeader>
              <DialogTitle className="text-xl">User Profile</DialogTitle>
              <DialogDescription>
                View details and interact with this user
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col items-center py-4 space-y-4">
              <Avatar className="h-24 w-24">
                <AvatarImage src={userProfile.photoURL || ""} />
                <AvatarFallback className="text-xl">
                  {userProfile.username ? userProfile.username.charAt(0).toUpperCase() : "U"}
                </AvatarFallback>
              </Avatar>
              
              <div className="text-center">
                <h3 className="text-xl font-semibold flex items-center justify-center gap-2">
                  {userProfile.username}
                  {userProfile.isAdmin && (
                    <Badge variant="secondary">Admin</Badge>
                  )}
                </h3>
                <p className="text-muted-foreground">{userProfile.email}</p>
              </div>
              
              <div className="grid grid-cols-2 gap-3 w-full text-center">
                {userProfile.age && (
                  <div>
                    <p className="text-sm text-muted-foreground">Age</p>
                    <p className="font-medium">{userProfile.age}</p>
                  </div>
                )}
                
                {userProfile.gender && (
                  <div>
                    <p className="text-sm text-muted-foreground">Gender</p>
                    <p className="font-medium capitalize">{userProfile.gender}</p>
                  </div>
                )}
              </div>
              
              {userProfile.about && (
                <div className="w-full">
                  <p className="text-sm text-muted-foreground mb-1">About</p>
                  <p className="bg-accent/50 p-3 rounded-md">{userProfile.about}</p>
                </div>
              )}
              
              <div className="flex gap-2 w-full">
                <Button 
                  className="flex-1" 
                  variant="default" 
                  onClick={handleStartChat}
                >
                  <MessageCircle className="mr-2 h-4 w-4" /> Private Chat
                </Button>
                
                {hasReceivedRequest ? (
                  <div className="flex gap-2 flex-1">
                    <Button 
                      variant="outline" 
                      onClick={handleAcceptFriendRequest}
                      className="flex-1"
                    >
                      <Check className="mr-2 h-4 w-4" /> Accept
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={handleDeclineFriendRequest}
                      className="flex-1"
                    >
                      <X className="mr-2 h-4 w-4" />
                    </Button>
                  </div>
                ) : isFriend ? (
                  <Button variant="secondary" disabled className="flex-1">
                    <Check className="mr-2 h-4 w-4" /> Friends
                  </Button>
                ) : requestSent || hasSentRequest ? (
                  <Button variant="outline" disabled className="flex-1">
                    <Mail className="mr-2 h-4 w-4" /> Request Sent
                  </Button>
                ) : (
                  <Button 
                    variant="outline" 
                    onClick={handleSendFriendRequest} 
                    className="flex-1"
                  >
                    <UserPlus className="mr-2 h-4 w-4" /> Add Friend
                  </Button>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="py-8 text-center">
            <p>User not found or profile unavailable</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
