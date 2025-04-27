
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { getFriendsList } from "@/lib/chat-service";
import { UserProfile } from "@/contexts/AuthContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquare, User } from "lucide-react";
import { Button } from "@/components/ui/button";

interface FriendsListProps {
  onStartChat: (userId: string) => void;
  onViewProfile: (userId: string) => void;
}

export default function FriendsList({ onStartChat, onViewProfile }: FriendsListProps) {
  const { currentUser } = useAuth();
  const [friends, setFriends] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadFriends = async () => {
      if (!currentUser) return;
      
      try {
        const friendsList = await getFriendsList(currentUser.uid);
        setFriends(friendsList);
      } catch (error) {
        console.error("Error loading friends:", error);
      } finally {
        setLoading(false);
      }
    };

    loadFriends();
  }, [currentUser]);

  if (loading) {
    return <div>Loading friends...</div>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Friends ({friends.length})</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {friends.map((friend) => (
            <div key={friend.uid} className="flex items-center justify-between p-2 hover:bg-accent rounded-lg">
              <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={friend.photoURL || ""} />
                  <AvatarFallback>
                    {friend.username?.charAt(0).toUpperCase() || "U"}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h4 className="font-medium">{friend.username}</h4>
                  <p className="text-sm text-muted-foreground">{friend.email}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => onViewProfile(friend.uid)}
                >
                  <User className="h-4 w-4" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => onStartChat(friend.uid)}
                >
                  <MessageSquare className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
          {friends.length === 0 && (
            <div className="text-center text-muted-foreground py-4">
              No friends yet
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
