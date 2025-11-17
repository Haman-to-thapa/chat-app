"use client";

import { User } from '@/context/AppContext';
import { CornerDownRight, CornerUpLeft, LogOut, MessageCircle, Plus, Search, UserCircle, X } from 'lucide-react';
import Link from 'next/link';
import React, { FC, useState } from 'react'

type Props = {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  showAllUsers: boolean;
  setShowAllUsers: (show: boolean | ((prev: boolean) => boolean)) => void;
  users: User[] | null;
  loggedInUser: User | null;
  chats: any[] | null;
  seletedUser: string | null;
  setSeletedUser: (userId: string | null) => void
  handleLogout: () => void;
  createChat: (user: User) => void;
  onlineUsers: string[];
}

const ChatSidebar: FC<Props> = ({
  sidebarOpen,
  setSidebarOpen,
  showAllUsers,
  setShowAllUsers,
  users,
  loggedInUser,
  chats,
  seletedUser,
  handleLogout,
  setSeletedUser,
  createChat,
  onlineUsers
}) => {

  const [searchQuery, setSearchQuery] = useState("")

  console.log("Online users:", onlineUsers);

  // Function to check if user is online (excluding current user)
  const isUserOnline = (userId: string) => {
    if (userId === loggedInUser?._id) return false;
    return onlineUsers.includes(userId);
  };

  return (
    <aside className={`fixed z-20 sm:static top-0 left-0 h-screen w-80 bg-gray-900 border-b border-gray-700 transform ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} sm:translate-x-0 transition-transform duration-300 flex flex-col`}>
      {/* header */}
      <div className="p-6 border-b border-gray-700">
        <div className="sm:hidden flex justify-end mb-4">
          <button
            onClick={() => setSidebarOpen(false)}
            className='p-2 hover:bg-gray-800 rounded-lg transition-colors'>
            <X className='w-5 h-5 text-gray-300' />
          </button>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-lg">
              <MessageCircle className='w-5 h-5 text-white' />
            </div>
            <h2 className="text-xl font-bold text-white">
              {showAllUsers ? "New Chat" : "Messages"}
            </h2>
          </div>
          <button
            className={`p-2.5 rounded-lg transition-colors ${showAllUsers ?
              "bg-red-600 hover:bg-red-700 text-white" :
              "bg-green-600 hover:bg-green-700 text-white"}`}
            onClick={() => setShowAllUsers((prev) => !prev)}
          >
            {showAllUsers ? <X className='w-4 h-4' /> : <Plus className='w-4 h-4' />}
          </button>
        </div>
      </div>

      {/* content */}
      <div className="flex-1 overflow-hidden flex flex-col">
        {showAllUsers ? (
          <div className="flex flex-col h-full">
            {/* Search Bar */}
            <div className="p-4 border-b border-gray-700">
              <div className="relative">
                <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400' />
                <input
                  type="text"
                  placeholder="Search Users..."
                  className='w-full pl-10 pr-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-blue-500'
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            {/* Users List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {users
                ?.filter((u) => u._id !== loggedInUser?._id && u.name.toLowerCase().includes(searchQuery.toLowerCase()))
                .map((user) => {
                  const online = isUserOnline(user._id);
                  return (
                    <button
                      key={user._id}
                      className='w-full text-left p-4 rounded-lg border border-gray-700 hover:border-gray-600 hover:bg-gray-800 transition-colors'
                      onClick={() => createChat(user)}
                    >
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <UserCircle className='w-10 h-10 text-gray-300' />
                          {online && (
                            <span className='absolute bottom-0 right-0 w-3 h-3 rounded-full bg-green-500 border-2 border-gray-900' />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-white truncate">
                              {user.name}
                            </span>
                          </div>
                          <div className="text-xs text-gray-400 mt-1 flex items-center">
                            {online ? (
                              <>
                                <span className="w-2 h-2 bg-green-500 rounded-full mr-1"></span>
                                Online
                              </>
                            ) : (
                              <>
                                <span className="w-2 h-2 bg-gray-500 rounded-full mr-1"></span>
                                Offline
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-4">
            {chats && chats.length > 0 ? (
              <div className="space-y-2">
                {chats.map((chat) => {
                  const otherUser = chat.user;
                  const latestMessage = chat.chat.latestMessage;
                  const isSelected = seletedUser === chat.chat._id;
                  const isSentByMe = latestMessage?.sender === loggedInUser?._id;
                  const unseenCount = chat.chat.unseenCount || 0;
                  const online = isUserOnline(otherUser._id);

                  return (
                    <button
                      key={chat.chat._id}
                      className={`w-full text-left p-4 rounded-lg border transition-colors ${isSelected
                          ? "bg-blue-600 border-blue-500"
                          : "border-gray-700 hover:border-gray-600 hover:bg-gray-800"
                        }`}
                      onClick={() => {
                        setSeletedUser(chat.chat._id);
                        setSidebarOpen(false);
                      }}
                    >
                      <div className="flex items-start gap-3">
                        <div className="relative flex-shrink-0">
                          <div className="w-12 h-12 rounded-full bg-gray-700 flex items-center justify-center">
                            <UserCircle className='w-7 h-7 text-gray-300' />
                          </div>
                          {online && (
                            <span className='absolute bottom-0 right-0 w-3 h-3 rounded-full bg-green-500 border-2 border-gray-900' />
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <span className={`font-semibold truncate ${isSelected ? "text-white" : "text-gray-200"}`}>
                              {otherUser.name}
                            </span>
                            {unseenCount > 0 && (
                              <div className="bg-red-600 text-white text-xs font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1">
                                {unseenCount > 99 ? "99+" : unseenCount}
                              </div>
                            )}
                          </div>

                          {latestMessage && (
                            <div className="flex items-center gap-2 text-sm text-gray-400">
                              {isSentByMe ? (
                                <CornerUpLeft size={14} className='text-blue-400 flex-shrink-0' />
                              ) : (
                                <CornerDownRight size={14} className='text-green-400 flex-shrink-0' />
                              )}
                              <span className="truncate flex-1">
                                {latestMessage.text || "📸 Image"}
                              </span>
                            </div>
                          )}

                          {/* Online status text */}
                          <div className="text-xs text-gray-500 mt-1 flex items-center">
                            {online ? (
                              <>
                                <span className="w-2 h-2 bg-green-500 rounded-full mr-1"></span>
                                Online
                              </>
                            ) : (
                              <>
                                <span className="w-2 h-2 bg-gray-500 rounded-full mr-1"></span>
                                Offline
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center py-8">
                <div className="p-4 bg-gray-800 rounded-full mb-4">
                  <MessageCircle className='w-8 h-8 text-gray-400' />
                </div>
                <p className="text-gray-400 font-medium">No conversations yet</p>
                <p className="text-sm text-gray-500 mt-1">
                  Start a new chat to begin messaging
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-700 space-y-2">
        <Link
          href={'/profile'}
          className='flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-800 transition-colors'
        >
          <div className="p-1.5 bg-gray-800 rounded-lg">
            <UserCircle className='w-4 h-4 text-gray-300' />
          </div>
          <span className='font-medium text-gray-300'>Profile</span>
        </Link>
        <button
          onClick={handleLogout}
          className='w-full flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-red-600 transition-colors text-gray-300 hover:text-white'
        >
          <div className="p-1.5 bg-red-600 rounded-lg">
            <LogOut className='w-4 h-4' />
          </div>
          <span className="font-medium">Logout</span>
        </button>
      </div>
    </aside>
  );
}

export default ChatSidebar;