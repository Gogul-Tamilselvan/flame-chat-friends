import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import DefaultGroupSettings from "@/components/admin/DefaultGroupSettings";

import { 
  getActiveUsers, 
  getAllChatRooms, 
  getAllUsers, 
  addUserToRoom, 
  removeUserFromRoom, 
  deleteRoom, 
  getDefaultGroup 
} from "@/lib/services/room"; // assuming all updated services are here

export default function AdminPanel() {
  const { currentUser, isAdmin, logout } = useAuth();
  const [activeUsersCount, setActiveUsersCount] = useState(0);
  const [totalRoomsCount, setTotalRoomsCount] = useState(0);
  const [totalUsersCount, setTotalUsersCount] = useState(0);
  const [users, setUsers] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);

  const navigate = useNavigate();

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

  if (!currentUser) {
    return <Navigate to="/admin-login" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/chat" replace />;
  }

  if (loading) {
    return <div>Loading...</div>;
  }

  const handleAddUser = async (roomId: string) => {
    const email = prompt("Enter user email to add:");
    if (!email) return;
    const user = users.find((u: any) => u.email === email);
    if (!user) {
      alert("User not found");
      return;
    }
    try {
      await addUserToRoom(roomId, {
        uid: user.uid,
        username: user.username,
        email: user.email,
      });
      const updatedRooms = await getAllChatRooms();
      setRooms(updatedRooms);
    } catch (error) {
      console.error(error);
    }
  };

  const handleRemoveUser = async (roomId: string, user: any) => {
    try {
      await removeUserFromRoom(roomId, {
        uid: user.uid,
        username: user.username,
        email: user.email,
      });
      const updatedRooms = await getAllChatRooms();
      setRooms(updatedRooms);
    } catch (error) {
      console.error(error);
    }
  };

  const handleDeleteRoom = async (roomId: string) => {
    if (!window.confirm("Are you sure you want to delete this room?")) return;
    try {
      await deleteRoom(roomId);
      const updatedRooms = await getAllChatRooms();
      setRooms(updatedRooms);
    } catch (error) {
      console.error(error);
    }
  };

  const handleGoToDefaultGroup = async () => {
    try {
      const groupId = await getDefaultGroup();
      if (groupId) {
        navigate(`/chat/${groupId}`);
      } else {
        alert("Default group is not set yet!");
      }
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-r from-gray-50 to-gray-100">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <div className="flex gap-4">
            <Button onClick={handleGoToDefaultGroup}>Go to Default Group Chat</Button>
            <Button variant="destructive" onClick={() => logout()}>Logout</Button>
          </div>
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

        <div className="grid grid-cols-1 gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Chat Rooms</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[600px] w-full">
                <div className="divide-y divide-gray-200">
                  {rooms.map((room: any) => (
                    <div key={room.id} className="py-4 space-y-2">
                      <p className="text-lg font-bold">{room.name}</p>
                      <p className="text-sm text-gray-600">
                        Created by: {room.createdBy?.username || "Unknown"} ({room.createdBy?.email})
                      </p>
                      <p className="text-xs text-gray-400">
                        Created at: {room.createdAt?.toDate().toLocaleString() || "Unknown"}
                      </p>

                      {/* User List */}
                      <div className="mt-2 space-y-1">
                        <p className="font-semibold text-sm">Users:</p>
                        {room.users?.length > 0 ? (
                          room.users.map((user: any) => (
                            <div key={user.uid} className="flex justify-between items-center">
                              <span className="text-sm">{user.username}</span>
                              <Button size="sm" variant="destructive" onClick={() => handleRemoveUser(room.id, user)}>
                                Remove
                              </Button>
                            </div>
                          ))
                        ) : (
                          <p className="text-xs text-gray-400">No users yet</p>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex gap-2 mt-3">
                        <Button size="sm" onClick={() => navigate(`/chat/${room.id}`)}>Open Chat</Button>
                        <Button size="sm" variant="outline" onClick={() => handleAddUser(room.id)}>Add User</Button>
                        <Button size="sm" variant="destructive" onClick={() => handleDeleteRoom(room.id)}>Delete Room</Button>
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
