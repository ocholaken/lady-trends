# Ladies Fashion Frontend

A modern, responsive React e-commerce website with Virtual Try-On and AI-powered recommendations.

## 🚀 Features

- **Responsive Design**: Mobile-first approach with beautiful UI/UX
- **Authentication System**: User registration, login, email verification, 2FA
- **Shopping Cart**: Full cart functionality with local storage
- **Virtual Try-On**: AR-powered clothing visualization (coming soon)
- **AI Recommendations**: Personalized product suggestions (coming soon)
- **Admin Dashboard**: Role-based access control for administrators
- **Modern Tech Stack**: React 18, Tailwind CSS, React Router, Context API

## 🛠️ Tech Stack

- **Frontend**: React 18, React Router v6
- **Styling**: Tailwind CSS with custom components
- **State Management**: React Context API + useReducer
- **HTTP Client**: Axios
- **Icons**: React Icons (Feather icons)
- **Animations**: Framer Motion
- **Notifications**: React Hot Toast
- **Data Fetching**: React Query

## 📦 Installation

1. **Navigate to the client directory:**
   ```bash
   cd client
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm start
   ```

4. **Open your browser:**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 🔧 Configuration

The frontend is configured to connect to your backend at `http://localhost:5000` through the proxy setting in `package.json`.

## 📱 Responsive Design

- **Mobile-first approach** with flexible grid system
- **Touch-friendly** interface for mobile devices
- **High-quality images** and smooth animations
- **Consistent typography** and whitespace
- **Perfect fitting** on all screen sizes

## 🎨 Design Features

- **Gradient backgrounds** and modern color scheme
- **Smooth transitions** and hover effects
- **Card-based layouts** with shadows and animations
- **Custom button styles** with hover states
- **Professional typography** using Inter and Playfair Display fonts

## 🚧 Current Status

### ✅ Completed
- Basic application structure and routing
- Authentication context and cart context
- Responsive navigation and footer
- Home page with hero section and features
- Login page with form validation
- 404 Not Found page
- Placeholder pages for shop and other features

### 🚧 In Progress
- Product listing and filtering
- Shopping cart functionality
- User registration and profile pages
- Virtual Try-On interface
- AI recommendation system

### 📋 Next Steps
1. Complete product management system
2. Implement Virtual Try-On with AR.js/Three.js
3. Build AI recommendation engine
4. Add payment processing
5. Implement affiliate system
6. Create admin dashboard

## 🎯 Development Commands

```bash
# Start development server
npm start

# Build for production
npm run build

# Run tests
npm test

# Eject from Create React App (not recommended)
npm run eject
```

## 🌐 Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)
- Mobile browsers (iOS Safari, Chrome Mobile)

## 📁 Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── auth/           # Authentication components
│   └── layout/         # Layout components (Navbar, Footer)
├── contexts/           # React Context providers
├── pages/              # Page components
│   ├── auth/           # Authentication pages
│   ├── admin/          # Admin dashboard pages
│   └── user/           # User profile pages
├── utils/              # Utility functions
├── App.js              # Main application component
└── index.js            # Application entry point
```

## 🔗 Backend Integration

This frontend connects to your Node.js/Express backend running on port 5000. Make sure your backend server is running before testing the frontend.

## 📞 Support

For questions or issues, please refer to the main project documentation or create an issue in the project repository.

---

**Happy coding! 🎉**
