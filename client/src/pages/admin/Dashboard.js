import React from 'react';
import { Link } from 'react-router-dom';

const AdminDashboard = () => {
  return (
    <div className="min-h-screen gradient-bg py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Admin Dashboard
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Coming soon! Administrative tools and analytics will be implemented here.
          </p>
          <div className="bg-white p-8 rounded-xl shadow-lg">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              🚧 Under Construction 🚧
            </h2>
            <p className="text-gray-600">
              This dashboard will include:
            </p>
            <ul className="text-left text-gray-600 mt-4 space-y-2 max-w-md mx-auto">
              <li>• User management and analytics</li>
              <li>• Sales and revenue tracking</li>
              <li>• Product inventory management</li>
              <li>• Order processing</li>
              <li>• System monitoring</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard; 