"use client";

import ChatSidebar from "@/components/ChatSidebar";
import Loading from "@/components/Loading";
import { chat_service, useAppData, User } from "@/context/AppContext";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import Cookies from "js-cookie";
import toast from "react-hot-toast";
import axios from "axios";
import ChatHeader from "@/components/ChatHeader";
import ChatMessages from "@/components/ChatMessages";
import MessageInput from "@/components/MessageInput";
import { SocketData } from "@/context/SocketContext";

export interface Message {
  _id: string;
  chatId: string;
  sender: string;
  text?: string;
  image?: {
    url: string;
    publicId: string;
  };
  messageType: "text" | "image";
  seen: boolean;
  seenAt?: string;
  createdAt: string;
}

const ChatApp = () => {
  const {
    loading,
    isAuth,
    logoutUser,
    chats,
    user: loggedInUser,
    users,
    fetchChats,
    fetchUsers,
    setChats
  } = useAppData();

  const { onlineUsers, socket } = SocketData();

  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [showAllUser, setShowAllUser] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [typingTimeOut, setTypingTimeOut] = useState<NodeJS.Timeout | null>(
    null
  );


  const router = useRouter();

  useEffect(() => {
    if (!isAuth && !loading) {
      router.push("/login");
    }
  }, [isAuth, router, loading]);

  const handleLogout = () => logoutUser();

  // create chat here
  async function createChat(u: User) {
    try {

      const token = Cookies.get("token");
      const { data } = await axios.post(`${chat_service}/api/v1/chat/new`, {
        userId: loggedInUser?._id,
        otherUserId: u._id
      }, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })
      setSelectedUser(data.chatId)
      setShowAllUser(false)
      await fetchChats()

    } catch (error) {
      toast.error("Failed to  start chat")
    }
  }


  const moveChatToTop = (chatId: string, newMessage: any, updatedUnseenCount = true) => {
    setChats((prev) => {
      if (!prev) return null;

      const updatedChats = [...prev]
      const ChatIndex = updatedChats.findIndex((chat) =>
        chat.chat._id === chatId
      );

      if (ChatIndex !== -1) {
        const [moveChat] = updatedChats.splice(ChatIndex, 1)

        const updatedChat = {
          ...moveChat,
          chat: {
            ...moveChat.chat,
            latestMessage: {
              text: newMessage.text,
              sender: newMessage.sender,
            },
            updatedAt: new Date().toString(),

            unseenCount: updatedUnseenCount && newMessage.sender !== loggedInUser?._id ? (moveChat.chat.unseenCount || 0) + 1 : moveChat.chat.unseenCount || 0,
          },
        };
        updatedChats.unshift(updatedChat)
      }

      return updatedChats
    })
  }


  const resetUnseenCount = (chatId: string) => {
    setChats((prev) => {
      if (!prev) return null;

      return prev.map((chat) => {
        if (chat.chat._id === chatId) {
          return {
            ...chat,
            chat: {
              ...chat.chat,
              unseenCount: 0
            }
          }
        }
        return chat;
      })
    })
  }


  // all chat fetch here
  async function fetchChat() {
    const token = Cookies.get("token");
    try {
      const { data } = await axios.get(`${chat_service}/api/v1/message/${selectedUser}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      setMessages(data.messages)
      setUser(data.user);
      await fetchChats();
    } catch (error) {
      console.log(error);
      toast.error("Failed to load messages")
    }
  }

  // showing typing 
  const handleTyping = (value: string) => {
    setMessage(value);

    if (!selectedUser || !socket) return;

    //socket setup

    if (value.trim()) {
      socket.emit('typing', {
        chatId: selectedUser,
        userId: loggedInUser?._id
      });
    }
    if (typingTimeOut) {
      clearTimeout(typingTimeOut)
    }

    const timeout = setTimeout(() => {
      socket.emit('stopTyping', {
        chatId: selectedUser,
        userId: loggedInUser?._id
      })
    }, 2000)

    setTypingTimeOut(timeout)

  }

  // message send 
  const handleMessageSend = async (e: any, imageFile?: File | null) => {
    e.preventDefault();

    if (!message.trim() && !imageFile) return;

    if (!selectedUser) return;
    // socket work

    if (typingTimeOut) {
      clearTimeout(typingTimeOut)
      setTypingTimeOut(null)
    }

    // stop typing 
    socket?.emit('stopTyping', {
      chatId: selectedUser,
      userId: loggedInUser?._id
    });

    const token = Cookies.get('token');

    try {

      const fromData = new FormData();

      fromData.append('chatId', selectedUser);

      if (message.trim()) {
        fromData.append('text', message)
      };

      if (imageFile) {
        fromData.append('image', imageFile)
      }

      const { data } = await axios.post(`${chat_service}/api/v1/message`, fromData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data"
        }
      })

      setMessages((prev) => {
        const currentMessages = prev || [];
        const messageExist = currentMessages.some((msg) => msg._id === data.message._id)

        if (!messageExist) {
          return [...currentMessages, data.message]
        }
        return currentMessages;
      });


      setMessage("");

      const displayText = imageFile ? '📸 image' : message;
      moveChatToTop(
        selectedUser!,
        {
          trxt: displayText,
          sender: data.sender
        }, false
      )

    } catch (error: any) {
      toast.error(error.response.data.message || "message not send")
    }
  }

  useEffect(() => {

    socket?.on('newMessage', (message) => {
      console.log('Recived new message', message);

      if (selectedUser === message.chatId) {
        setMessages((prev) => {
          const currentMessages = prev || [];

          const messageExists = currentMessages.some(
            (msg) => msg._id === message._id
          )
          if (!messageExists) {
            return [...currentMessages, message]
          }
          return currentMessages;
        });

        moveChatToTop(message.chatId, message, false);
      } else {
        moveChatToTop(message.chatId, message, true)
      }
    })


    socket?.on('messagesSeen', (data) => {
      console.log("Message seen by ", data);

      if (selectedUser === data.chatId) {
        setMessages((prev) => {
          if (!prev) return null;
          return prev.map((msg) => {
            if (msg.sender === loggedInUser?._id && data.messageIds && data.messageIds.includes(msg._id)) {
              return {
                ...msg,
                seen: true,
                seenAt: new Date().toString()
              }
            } else if (msg.sender === loggedInUser?._id && !data.messageIds) {
              return {
                ...msg,
                seen: true,
                seenAt: new Date().toString(),
              }
            }
            return msg;
          })

        })
      }
    })


    socket?.on('userTyping', (data) => {
      console.log('recieved user typing', data);
      if (data.chatId === selectedUser && data.userId !== loggedInUser?._id) {
        setIsTyping(true)
      }
    });

    socket?.on('userStoppedTyping', (data) => {
      console.log('recieved user stopped typing', data);
      if (data.chatId === selectedUser && data.userId !== loggedInUser?._id) {
        setIsTyping(false)
      }
    });

    return () => {
      socket?.off('newMessage')
      socket?.off('messagesSeen')
      socket?.off('userTyping');
      socket?.off('userStoppedTyping')

    }

  }, [socket, selectedUser, setChats, loggedInUser?._id])


  useEffect(() => {
    if (selectedUser) {
      fetchChat();
      setIsTyping(false);

      resetUnseenCount(selectedUser);

      socket?.emit('joinChat', selectedUser);

      return () => {
        socket?.emit('leaveCha', selectedUser);
        setMessages(null)
      }
    }
  }, [selectedUser, socket]);


  useEffect(() => {
    return () => {
      if (typingTimeOut) {
        clearTimeout(typingTimeOut)
      }
    }
  }, [typingTimeOut])


  if (loading) return <Loading />;

  return (
    <div className="min-h-screen bg-gray-900 text-white relative flex">
      <ChatSidebar
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        showAllUsers={showAllUser}
        users={users}
        loggedInUser={loggedInUser}
        chats={chats}
        seletedUser={selectedUser}
        setSeletedUser={setSelectedUser}
        handleLogout={handleLogout}
        setShowAllUsers={setShowAllUser}
        createChat={createChat}
        onlineUsers={onlineUsers}
      />
      <div className="flex-1 flex flex-col">
        {/* Chat Header */}
        <ChatHeader
          user={user}
          isTyping={isTyping}
          setSidebarOpen={setSidebarOpen}
          onlineUsers={onlineUsers}
        />

        {/* Chat Messages - This will take available space */}
        <div className="flex-1 overflow-hidden">
          <ChatMessages
            selectedUser={selectedUser}
            messages={messages}
            loggedInUser={loggedInUser}
          />
        </div>

        {/* Message Input - Fixed at bottom */}
        <MessageInput
          selectedUser={selectedUser}
          message={message}
          setMessage={handleTyping}
          handleMessageSend={handleMessageSend}
        />
      </div>
    </div>

  );
};

export default ChatApp;
