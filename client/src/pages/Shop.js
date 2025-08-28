import React from 'react';

const Shop = () => {
  return (
    <div className="min-h-screen gradient-bg py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Shop Our Collection
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Coming soon! We're working on bringing you the best fashion collection with advanced filtering and search.
          </p>
          <div className="bg-white p-8 rounded-xl shadow-lg">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              🚧 Under Construction 🚧
            </h2>
            <p className="text-gray-600">
              Our shop page is being built with:
            </p>
            <ul className="text-left text-gray-600 mt-4 space-y-2 max-w-md mx-auto">
              <li>• Product grid with beautiful images</li>
              <li>• Advanced filtering and sorting</li>
              <li>• Search functionality</li>
              <li>• AI-powered recommendations</li>
              <li>• Virtual try-on integration</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Shop; 