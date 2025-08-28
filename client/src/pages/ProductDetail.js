import React from 'react';

const ProductDetail = () => {
  return (
    <div className="min-h-screen gradient-bg py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Product Details
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Coming soon! Product detail page with images, descriptions, and add to cart functionality.
          </p>
          <div className="bg-white p-8 rounded-xl shadow-lg">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              🚧 Under Construction 🚧
            </h2>
            <p className="text-gray-600">
              This page will include:
            </p>
            <ul className="text-left text-gray-600 mt-4 space-y-2 max-w-md mx-auto">
              <li>• High-quality product images</li>
              <li>• Detailed product descriptions</li>
              <li>• Size and color selection</li>
              <li>• Add to cart functionality</li>
              <li>• Customer reviews and ratings</li>
              <li>• Virtual try-on integration</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetail; 