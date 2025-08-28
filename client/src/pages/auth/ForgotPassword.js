import React from 'react';
import { Link } from 'react-router-dom';

const ForgotPassword = () => {
  return (
    <div className="min-h-screen gradient-bg flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full text-center">
        <h2 className="text-3xl font-bold text-gray-900 mb-4">
          Forgot Password
        </h2>
        <p className="text-gray-600 mb-8">
          Coming soon! Password reset functionality will be implemented here.
        </p>
        <Link to="/login" className="btn-primary">
          Back to Login
        </Link>
      </div>
    </div>
  );
};

export default ForgotPassword; 