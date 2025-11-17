"use client"

import Loading from "@/components/Loading";
import { useAppData, user_service } from "@/context/AppContext";
import axios from "axios";
import { ArrowRight, Loader2, Mail } from "lucide-react";
import { redirect, useRouter } from "next/navigation";
import React, { useState } from "react";
import toast from "react-hot-toast";

const LoginPage = () => {

  const [email, setEmail] = useState<string>('')
  const [loading, setLoading] = useState<boolean>(false)

  const router = useRouter();
  const { isAuth, loading: userLaoding } = useAppData()

  const handleSubmit = async (e: React.FormEvent<HTMLElement>): Promise<void> => {
    e.preventDefault();
    setLoading(true);

    try {

      const { data } = await axios.post(`${user_service}/api/v1/login`, {
        email
      })
      toast.success(data.message);
      router.push(`/verify?email=${email}`)

    } catch (error: any) {
      toast.error(error.response.data.message)
    }

  }

  if (userLaoding) return <Loading />
  if (isAuth) return redirect('/chat')

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        <div className="bg-gray-800/60 backdrop-blur-xl border border-gray-700 rounded-2xl p-8 shadow-2xl">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="mx-auto w-20 h-20 bg-blue-600/90 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-600/30 mb-6">
              <Mail size={40} className="text-white" />
            </div>
            <h1 className="text-3xl font-extrabold text-white mb-2">
              Welcome to ChatApp
            </h1>
            <p className="text-gray-400 text-base">
              Enter your email to continue your journey.
            </p>
          </div>

          {/* Form */}
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-300 mb-2"
              >
                Email Address
              </label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                required
                className="w-full px-4 py-3 rounded-lg bg-gray-700 border border-gray-600 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all shadow-md hover:shadow-blue-600/30"
              disabled={loading}
            >
              {
                loading ? (
                  <div className="flex items-center justify-center gap-2">
                    <Loader2 className="w-5 h-5" />
                    Sending Otp to your email....
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-2">
                    <span>Send Verification Code</span>
                    <ArrowRight className="w-5 h-5" />
                  </div>
                )
              }

            </button>
          </form>

          {/* Footer text */}
          <p className="text-center text-gray-500 text-sm mt-8">
            © {new Date().getFullYear()} ChatApp. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
