
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { setDefaultGroup, getDefaultGroup, getAllChatRooms } from "@/lib/chat-service";
import { toast } from "@/hooks/use-toast";

interface Room {
  id: string;
  name: string;
}

export default function DefaultGroupSettings() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [allRooms, defaultRoom] = await Promise.all([
          getAllChatRooms(),
          getDefaultGroup()
        ]);
        setRooms(allRooms);
        if (defaultRoom) {
          setSelectedRoom(defaultRoom);
        }
      } catch (error) {
        console.error("Error loading rooms:", error);
        toast({
          title: "Error",
          description: "Could not load rooms",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const handleSetDefaultGroup = async () => {
    if (!selectedRoom) return;
    
    try {
      await setDefaultGroup(selectedRoom);
      toast({
        title: "Success",
        description: "Default group updated successfully",
      });
    } catch (error) {
      console.error("Error setting default group:", error);
      toast({
        title: "Error",
        description: "Could not update default group",
        variant: "destructive",
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Default Group Settings</CardTitle>
        <CardDescription>
          Set the default group chat for new users
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Select
          value={selectedRoom}
          onValueChange={setSelectedRoom}
          disabled={loading}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select a room" />
          </SelectTrigger>
          <SelectContent>
            {rooms.map((room) => (
              <SelectItem key={room.id} value={room.id}>
                {room.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button 
          onClick={handleSetDefaultGroup} 
          disabled={!selectedRoom || loading}
        >
          Set as Default Group
        </Button>
      </CardContent>
    </Card>
  );
}
