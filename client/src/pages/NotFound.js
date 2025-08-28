import React from 'react';
import { Link } from 'react-router-dom';
import { FiHome, FiArrowLeft, FiSearch } from 'react-icons/fi';

const NotFound = () => {
  return (
    <div className="min-h-screen gradient-bg flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full text-center">
        {/* 404 Icon */}
        <div className="mb-8">
          <div className="mx-auto w-32 h-32 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
            <FiSearch className="w-16 h-16 text-white" />
          </div>
        </div>

        {/* Error Message */}
        <h1 className="text-6xl font-bold text-gray-900 mb-4">404</h1>
        <h2 className="text-2xl font-semibold text-gray-700 mb-4">
          Page Not Found
        </h2>
        <p className="text-gray-600 mb-8">
          Oops! The page you're looking for doesn't exist. It might have been moved, 
          deleted, or you entered the wrong URL.
        </p>

        {/* Action Buttons */}
        <div className="space-y-4">
          <Link
            to="/"
            className="btn-primary w-full inline-flex justify-center items-center py-3"
          >
            <FiHome className="mr-2 h-5 w-5" />
            Go to Homepage
          </Link>
          
          <button
            onClick={() => window.history.back()}
            className="btn-secondary w-full inline-flex justify-center items-center py-3"
          >
            <FiArrowLeft className="mr-2 h-5 w-5" />
            Go Back
          </button>
        </div>

        {/* Additional Help */}
        <div className="mt-8 p-4 bg-white rounded-lg shadow-sm">
          <h3 className="text-sm font-medium text-gray-900 mb-2">
            Looking for something specific?
          </h3>
          <div className="flex flex-wrap justify-center gap-2 text-sm">
            <Link
              to="/shop"
              className="text-purple-600 hover:text-purple-700 hover:underline"
            >
              Shop
            </Link>
            <span className="text-gray-400">•</span>
            <Link
              to="/virtual-tryon"
              className="text-purple-600 hover:text-purple-700 hover:underline"
            >
              Virtual Try-On
            </Link>
            <span className="text-gray-400">•</span>
            <Link
              to="/contact"
              className="text-purple-600 hover:text-purple-700 hover:underline"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotFound; 