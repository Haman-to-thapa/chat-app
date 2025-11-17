'use client'

import { useAppData, user_service } from '@/context/AppContext'
import { useRouter } from 'next/navigation';
import React, { FormEvent, useEffect, useState } from 'react'
import Cookies from 'js-cookie';
import axios from 'axios';
import toast from 'react-hot-toast';
import Loading from '@/components/Loading';
import { ArrowLeft, Save, User, UserCircle, Edit, X } from 'lucide-react';

const ProfilePage = () => {

  const { user, isAuth, loading, setUser } = useAppData();

  const [isEdit, setIsEdit] = useState(false);
  const [name, setName] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const router = useRouter()

  const editHandler = () => {
    setIsEdit(!isEdit);
    setName(user?.name || "");
  }

  const cancelEdit = () => {
    setIsEdit(false);
    setName(user?.name || "");
  }

  const submitHandler = async (e: FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("Name cannot be empty");
      return;
    }

    if (name === user?.name) {
      toast.error("No changes made");
      setIsEdit(false);
      return;
    }

    setIsSubmitting(true);
    const token = Cookies.get('token')

    try {
      const { data } = await axios.post(`${user_service}/api/v1/update/user`, { name }, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
      );

      Cookies.set('token', data.token, {
        expires: 15,
        secure: false,
        path: '/',
      });

      toast.success(data.message || "Profile updated successfully");
      setUser(data.user);
      setIsEdit(false);

    } catch (error: any) {
      console.error('Update error:', error);
      toast.error(error.response?.data?.message || "Failed to update profile");
    } finally {
      setIsSubmitting(false);
    }
  }

  useEffect(() => {
    if (!isAuth && !loading) {
      router.push("/login")
    }
  }, [isAuth, router, loading])

  if (loading) return <Loading />

  return (
    <div className="min-h-screen bg-gray-900 p-4">
      <div className="max-w-2xl mx-auto pt-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <button
            onClick={() => router.push('/chat')}
            className='p-3 bg-gray-800 hover:bg-gray-700 rounded-lg border border-gray-700 transition-colors duration-200'
          >
            <ArrowLeft className='w-5 h-5 text-gray-300' />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-white">
              Profile Settings
            </h1>
            <p className="text-gray-400 mt-1">
              Manage your account information
            </p>
          </div>
        </div>

        {/* Profile Card */}
        <div className="bg-gray-800 rounded-xl border border-gray-700 shadow-2xl overflow-hidden">
          {/* Profile Header */}
          <div className="bg-gradient-to-r from-gray-700 to-gray-800 p-8 border-b border-gray-600">
            <div className="flex items-center gap-6">
              <div className="relative">
                <div className="w-24 h-24 rounded-full bg-gray-600 flex items-center justify-center border-4 border-gray-800">
                  <UserCircle className='w-12 h-12 text-gray-300' />
                </div>
                <div className="absolute -bottom-1 -right-1 w-7 h-7 bg-green-500 rounded-full border-4 border-gray-800 flex items-center justify-center">
                  <div className="w-2 h-2 bg-white rounded-full"></div>
                </div>
              </div>
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-white mb-2">
                  {user?.name || "User"}
                </h2>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <p className="text-green-400 text-sm font-medium">Online now</p>
                </div>
                <p className="text-gray-300 text-sm mt-1">{user?.email}</p>
              </div>
            </div>
          </div>

          {/* Profile Content */}
          <div className="p-8">
            <div className="space-y-8">
              {/* Name Section */}
              <div>
                <label className='block text-lg font-semibold text-white mb-4'>
                  Display Name
                </label>

                {isEdit ? (
                  <form onSubmit={submitHandler} className='space-y-4'>
                    <div className="relative">
                      <User className='absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400' />
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Enter your name"
                        className="w-full pl-12 pr-4 py-4 bg-gray-700 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200"
                        autoFocus
                        maxLength={50}
                      />
                    </div>
                    <div className="flex gap-3">
                      <button
                        type='submit'
                        disabled={isSubmitting}
                        className='flex items-center gap-3 px-8 py-4 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold rounded-xl transition-colors duration-200 min-w-[140px] justify-center'
                      >
                        {isSubmitting ? (
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                          <Save className='w-5 h-5' />
                        )}
                        {isSubmitting ? "Saving..." : "Save Changes"}
                      </button>
                      <button
                        type='button'
                        onClick={cancelEdit}
                        disabled={isSubmitting}
                        className='flex items-center gap-3 px-8 py-4 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-500 text-white font-semibold rounded-xl transition-colors duration-200'
                      >
                        <X className='w-5 h-5' />
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex items-center justify-between p-6 bg-gray-700 rounded-xl border border-gray-600 hover:border-gray-500 transition-colors duration-200">
                    <div className="flex items-center gap-4">
                      <User className='w-6 h-6 text-gray-400' />
                      <div>
                        <span className='text-white font-medium text-lg block'>
                          {user?.name || "Not set"}
                        </span>
                        <span className='text-gray-400 text-sm'>
                          Your display name in chats
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={editHandler}
                      className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors duration-200"
                    >
                      <Edit className='w-4 h-4' />
                      Edit
                    </button>
                  </div>
                )}
              </div>

              {/* Additional Info Section */}
              <div className="pt-6 border-t border-gray-700">
                <h3 className="text-lg font-semibold text-white mb-4">Account Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-gray-700 p-4 rounded-lg border border-gray-600">
                    <p className="text-gray-400 text-sm">User ID</p>
                    <p className="text-white font-mono text-sm truncate">{user?._id}</p>
                  </div>
                  <div className="bg-gray-700 p-4 rounded-lg border border-gray-600">
                    <p className="text-gray-400 text-sm">Account Created</p>

                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 text-center">
            <div className="text-2xl font-bold text-blue-400 mb-2">0</div>
            <div className="text-gray-400 text-sm">Total Chats</div>
          </div>
          <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 text-center">
            <div className="text-2xl font-bold text-green-400 mb-2">0</div>
            <div className="text-gray-400 text-sm">Active Now</div>
          </div>
          <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 text-center">
            <div className="text-2xl font-bold text-purple-400 mb-2">100%</div>
            <div className="text-gray-400 text-sm">Profile Complete</div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProfilePage