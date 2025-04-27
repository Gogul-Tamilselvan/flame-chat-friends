import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getActiveUsers, getAllChatRooms, getAllUsers, createChatRoom } from "@/lib/services"; // <-- createChatRoom added here
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import DefaultGroupSettings from "@/components/admin/DefaultGroupSettings";

export default function AdminPanel() {
  const { currentUser, isAdmin, logout } = useAuth();
  const [activeUsersCount, setActiveUsersCount] = useState(0);
  const [totalRoomsCount, setTotalRoomsCount] = useState(0);
  const [totalUsersCount, setTotalUsersCount] = useState(0);
  const [users, setUsers] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);

  const [newRoomName, setNewRoomName] = useState("");
  const [creatingRoom, setCreatingRoom] = useState(false);

  useEffect(() => {
    if (!currentUser || !isAdmin) {
      return;
    }

    const fetchData = async () => {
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

  const handleCreateRoom = async () => {
    if (!newRoomName.trim()) return;

    setCreatingRoom(true);
    try {
      await createChatRoom(newRoomName.trim(), {
        uid: currentUser.uid,
        username: currentUser.username,
        email: currentUser.email,
      });
      setNewRoomName("");
      const allRooms = await getAllChatRooms();
      setRooms(allRooms);
    } catch (error) {
      console.error("Error creating room:", error);
    } finally {
      setCreatingRoom(false);
    }
  };

  if (!currentUser) {
    return <Navigate to="/admin-login" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/chat" replace />;
  }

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

        {/* Create Room Form */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Create New Chat Room</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Enter room name"
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                className="flex-1 px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <Button onClick={handleCreateRoom} disabled={creatingRoom}>
                {creatingRoom ? "Creating..." : "Create"}
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="container py-6 space-y-6">
          <DefaultGroupSettings />
        </div>

        <div className="grid grid-cols-1 gap-4">
          <Card>
            <CardHeader>
              <CardTitle>User List</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px] w-full">
                <div className="divide-y divide-gray-200">
                  {users.map((user: any) => (
                    <div key={user.uid} className="py-2">
                      <div className="flex items-center space-x-4">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={user.photoURL || ""} alt={user.username} />
                          <AvatarFallback>{user.username?.charAt(0).toUpperCase() || "U"}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium text-gray-900">{user.username}</p>
                          <p className="text-sm text-gray-500">{user.email}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Chat Rooms</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px] w-full">
                <div className="divide-y divide-gray-200">
                  {rooms.map((room: any) => (
                    <div key={room.id} className="py-2">
                      <p className="text-sm font-medium text-gray-900">{room.name}</p>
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
