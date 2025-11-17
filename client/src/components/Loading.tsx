'use client'

import React from "react";

type Props = {};

const Loading = (props: Props) => {
  return (
    <div className="flex items-center justify-center h-screen bg-gray-50">
      <div className="flex flex-col items-center space-y-4">
        {/* Spinner */}
        <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin"></div>

        {/* Text */}
        <p className="text-gray-700 text-lg font-medium animate-pulse">Loading...</p>
      </div>
    </div>
  );
};

export default Loading;
