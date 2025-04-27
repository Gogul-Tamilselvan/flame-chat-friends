import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getActiveUsers, getAllChatRooms, getAllUsers, createChatRoom, addUserToRoom, removeUserFromRoom, deleteRoom } from "@/lib/services";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import DefaultGroupSettings from "@/components/admin/DefaultGroupSettings";

export default function AdminPanel() {
  const { currentUser, isAdmin, logout } = useAuth();
  const [activeUsersCount, setActiveUsersCount] = useState(0);
  const [totalRoomsCount, setTotalRoomsCount] = useState(0);
  const [totalUsersCount, setTotalUsersCount] = useState(0);
  const [users, setUsers] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [roomName, setRoomName] = useState("");

  // Fetch data on mount or user status change
  useEffect(() => {
    if (!currentUser || !isAdmin) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        const activeUsers = await getActiveUsers();
        const allRooms = await getAllChatRooms();
        const allUsers = await getAllUsers();

        setActiveUsersCount(activeUsers.length);
        setTotalRoomsCount(allRooms.length);
        setTotalUsersCount(allUsers.length);
        setUsers(allUsers);
        setRooms(allRooms);
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [currentUser, isAdmin]);

  if (!currentUser) {
    return <Navigate to="/admin-login" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/chat" replace />;
  }

  const handleCreateRoom = async () => {
    if (!roomName.trim()) return;

    try {
      await createChatRoom(roomName, {
        uid: currentUser?.uid,
        username: currentUser?.displayName || '',
        email: currentUser?.email || ''
      });

      // Add the new room to the rooms list without fetching again
      setRooms(prevRooms => [...prevRooms, { name: roomName, createdBy: currentUser?.displayName, createdAt: new Date() }]);
      setRoomName(""); // Clear input after creation
    } catch (error) {
      console.error("Error creating room:", error);
    }
  };

  const handleAddUser = async (roomId: string, user: any) => {
    try {
      await addUserToRoom(roomId, user);
      // Update the room users locally
      setRooms(prevRooms =>
        prevRooms.map(room =>
          room.id === roomId ? { ...room, users: [...room.users, user] } : room
        )
      );
    } catch (error) {
      console.error("Error adding user:", error);
    }
  };

  const handleRemoveUser = async (roomId: string, user: any) => {
    try {
      await removeUserFromRoom(roomId, user);
      // Update the room users locally
      setRooms(prevRooms =>
        prevRooms.map(room =>
          room.id === roomId ? { ...room, users: room.users.filter((u: any) => u.uid !== user.uid) } : room
        )
      );
    } catch (error) {
      console.error("Error removing user:", error);
    }
  };

  const handleDeleteRoom = async (roomId: string) => {
    try {
      await deleteRoom(roomId);
      // Remove room from local state
      setRooms(prevRooms => prevRooms.filter(room => room.id !== roomId));
    } catch (error) {
      console.error("Error deleting room:", error);
    }
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-r from-gray-50 to-gray-100">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <Button variant="destructive" onClick={() => logout()}>Logout</Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card>
            <CardHeader>
              <CardTitle>Active Users</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{activeUsersCount}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Total Chat Rooms</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalRoomsCount}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Total Users</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalUsersCount}</div>
            </CardContent>
          </Card>
        </div>

        <div className="container py-6 space-y-6">
          <DefaultGroupSettings />
        </div>

        <div className="mb-6">
          <input
            type="text"
            className="border px-4 py-2 rounded-md"
            placeholder="Enter Room Name"
            value={roomName}
            onChange={(e) => setRoomName(e.target.value)}
          />
          <Button onClick={handleCreateRoom} className="ml-4">Create Room</Button>
        </div>

        <div className="grid grid-cols-1 gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Chat Rooms</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px] w-full">
                <div className="divide-y divide-gray-200">
                  {rooms.map((room: any) => (
                    <div key={room.id} className="py-2">
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{room.name}</p>
                          <p className="text-sm text-gray-500">Created by {room.createdBy} on {room.createdAt?.toDate().toLocaleString()}</p>
                        </div>
                        <div className="flex space-x-2">
                          <Button onClick={() => handleDeleteRoom(room.id)}>Delete</Button>
                          <Button onClick={() => handleAddUser(room.id, currentUser)}>Add User</Button>
                          <Button onClick={() => handleRemoveUser(room.id, currentUser)}>Remove User</Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
