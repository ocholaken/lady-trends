@echo off
echo Starting Ladies Fashion Frontend...
echo.
echo Make sure your backend server is running on port 5000 first!
echo.
cd client
echo Installing dependencies...
npm install
echo.
echo Starting React development server...
echo Frontend will be available at: http://localhost:3000
echo.
npm start
pause 