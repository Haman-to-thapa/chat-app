import { Loader2, Paperclip, Send, X } from 'lucide-react';
import React, { FC, useState, useRef } from 'react'

type Props = {
  selectedUser: string | null;
  message: string;
  setMessage: (message: string) => void;
  handleMessageSend: (e: any, imageFile?: File | null) => void;
}

const MessageInput: FC<Props> = ({ selectedUser, message, setMessage, handleMessageSend }) => {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message?.trim() && !imageFile) return;

    setIsUploading(true);
    try {
      await handleMessageSend(e, imageFile);
      setMessage('');
      setImageFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith("image/")) {
      setImageFile(file);
    }
  };

  const removeImage = () => {
    setImageFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  if (!selectedUser) return null;

  return (
    <div className="border-t border-gray-700 pt-3">
      {/* Image Preview */}
      <div className="flex">
        {imageFile && (
          <div className="px-4 pb-2">
            <div className="relative w-fit">
              <img
                src={URL.createObjectURL(imageFile)}
                alt="Preview"
                className="w-24 h-24 object-cover rounded-lg border-2 border-gray-600"
              />
              <button
                type="button"
                className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 rounded-full p-1 transition-colors"
                onClick={removeImage}
                aria-label="Remove image"
              >
                <X className="w-3 h-3 text-white" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="px-4 pb-4">
        <div className="flex items-center gap-2">
          {/* File Input */}
          <label className="cursor-pointer bg-gray-700 hover:bg-gray-600 rounded-lg p-3 transition-colors flex items-center justify-center">
            <Paperclip size={18} className="text-gray-300" />
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
              disabled={isUploading}
            />
          </label>

          {/* Message Input */}
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="flex-1 bg-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder={imageFile ? "Add a caption..." : "Type a message..."}
            disabled={isUploading}
          />

          {/* Send Button */}
          <button
            type="submit"
            disabled={(!imageFile && !message.trim()) || isUploading}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 px-4 py-3 rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed text-white min-w-[80px] justify-center"
          >
            {isUploading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

export default MessageInput;