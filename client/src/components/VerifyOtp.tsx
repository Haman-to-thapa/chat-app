"use client";

import axios from "axios";
import { ArrowRight, ChevronLeft, Loader2, Lock } from "lucide-react";
import { redirect, useRouter, useSearchParams } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";
import Cookies from "js-cookie";
import { useAppData, user_service } from "@/context/AppContext";
import Loading from "./Loading";
import toast from "react-hot-toast";

const VerifyOtp = () => {
  const [loading, setLoading] = useState<boolean>(false);
  const [otp, setOtp] = useState<string[]>(["", "", "", "", "", ""]);
  const [error, setError] = useState<string>("");
  const [resendLoading, setResendLoading] = useState(false);
  const [timer, setTimer] = useState(60);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const searchParams = useSearchParams();
  const email: string = searchParams.get("email") || "";
  const router = useRouter();
  const { isAuth, setIsAuth, setUser, loading: authLoading, fetchChats, fetchUsers } = useAppData()

  // Redirect if no email provided
  useEffect(() => {
    if (!email) {
      router.push('/login');
    }
  }, [email, router]);

  // ⏱️ Start 60-sec countdown
  useEffect(() => {
    if (timer > 0) {
      const interval = setInterval(() => setTimer((prev) => prev - 1), 1000);
      return () => clearInterval(interval);
    }
  }, [timer]);

  // 🔢 Handle OTP change
  const handleInputChange = (index: number, value: string): void => {
    if (!/^[0-9]?$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    setError("");

    // Auto-focus next input if value entered
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all digits are filled
    if (value && index === 5) {
      const finalOtp = [...newOtp];
      if (finalOtp.every(digit => digit !== "")) {
        handleSubmit();
      }
    }
  };

  // ⌨️ Handle key events
  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === "Backspace") {
      if (!otp[index] && index > 0) {
        // Move to previous input if current is empty
        inputRefs.current[index - 1]?.focus();
      } else if (otp[index]) {
        // Clear current input if it has value
        const newOtp = [...otp];
        newOtp[index] = "";
        setOtp(newOtp);
      }
    }

    if (e.key === "Enter") {
      e.preventDefault();
      handleSubmit();
    }

    if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
    if (e.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  // 📋 Handle paste
  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>): void => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pastedData.length === 6) {
      const newOtp = pastedData.split("");
      setOtp(newOtp);
      inputRefs.current[5]?.focus();

      // Auto-submit after paste
      setTimeout(() => {
        handleSubmit();
      }, 100);
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const otpValue = otp.join("");
    if (otpValue.length !== 6) {
      setError("Please enter a valid 6-digit code");
      return;
    }

    setError("");
    setLoading(true);

    try {
      console.log("Sending verification request:", { email, otp: otpValue });

      const { data } = await axios.post(`${user_service}/api/v1/verify`, {
        email,
        otp: otpValue,
      });

      toast.success(data.message);

      // Store token securely
      Cookies.set('token', data.token, {
        expires: 15,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: "/"
      });

      setOtp(["", "", "", "", "", ""]);
      setUser(data.user);
      setIsAuth(true);

      // Fetch necessary data
      await Promise.all([
        fetchChats(),
        fetchUsers()
      ]);

      router.push('/chat');

    } catch (err: any) {
      console.error("Verification error:", err);

      // Clear OTP on error for security
      setOtp(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();

      if (err.response?.data?.message) {
        const errorMessage = err.response.data.message;
        setError(errorMessage);
        toast.error(errorMessage);
      } else if (err.request) {
        const errorMessage = "Network error. Please check your connection.";
        setError(errorMessage);
        toast.error(errorMessage);
      } else {
        const errorMessage = "An unexpected error occurred.";
        setError(errorMessage);
        toast.error(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (timer > 0) return; // Prevent resend if timer is still running

    setResendLoading(true);
    setError("");

    try {
      const { data } = await axios.post(`${user_service}/api/v1/resend-otp`, {
        email
      });

      toast.success(data.message);
      setTimer(60);
      setOtp(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();

    } catch (error: any) {
      console.error("Resend OTP error:", error);

      if (error.response?.data?.message) {
        setError(error.response.data.message);
        toast.error(error.response.data.message);
      } else if (error.request) {
        setError("Network error. Please check your connection.");
        toast.error("Network error. Please check your connection.");
      } else {
        setError("Failed to resend OTP. Please try again.");
        toast.error("Failed to resend OTP. Please try again.");
      }
    } finally {
      setResendLoading(false);
    }
  };

  if (authLoading) return <Loading />

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        <div className="bg-gray-800/60 backdrop-blur-xl border border-gray-700 rounded-2xl p-8 shadow-2xl">
          {/* Header */}
          <div className="text-center mb-8 relative">
            <button
              className="absolute top-0 left-0 p-2 text-gray-300 hover:text-white"
              onClick={() => router.push('/login')}
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <div className="mx-auto w-20 h-20 bg-blue-600/90 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-600/30 mb-6">
              <Lock size={40} className="text-white" />
            </div>
            <h1 className="text-3xl font-extrabold text-white mb-2">
              Verify Your Email
            </h1>
            <p className="text-gray-400 text-base">
              We have sent a 6-digit code to
            </p>
            <p className="text-blue-400 font-medium break-all">{email}</p>
          </div>

          {/* OTP Form */}
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div>
              <label
                htmlFor="otp"
                className="block text-sm font-medium text-gray-300 mb-4 text-center"
              >
                Enter your 6-digit OTP
              </label>

              <div className="flex justify-center space-x-3">
                {otp.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => {
                      inputRefs.current[index] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleInputChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    onPaste={index === 0 ? handlePaste : undefined}
                    className="w-12 h-12 text-center text-xl font-bold border-2 border-gray-600 rounded-lg bg-gray-700 text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  />
                ))}
              </div>

              {error && (
                <p className="text-red-400 text-sm text-center mt-3">{error}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all shadow-md hover:shadow-blue-600/30 disabled:opacity-50"
            >
              {loading ? (
                <div className="flex items-center justify-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Verifying...
                </div>
              ) : (
                <div className="flex items-center justify-center gap-2">
                  <span>Verify</span>
                  <ArrowRight className="w-5 h-5" />
                </div>
              )}
            </button>
          </form>

          {/* Resend OTP */}
          <div className="text-center mt-6 text-gray-400 text-sm">
            {timer > 0 ? (
              <p>Resend code in <span className="text-blue-400">{timer}s</span></p>
            ) : (
              <button
                onClick={handleResendOtp}
                disabled={resendLoading}
                className="text-blue-400 hover:text-blue-300 hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {resendLoading ? "Sending..." : "Resend Code"}
              </button>
            )}
          </div>

          <p className="text-center text-gray-500 text-sm mt-8">
            © {new Date().getFullYear()} ChatApp. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
};

export default VerifyOtp;