# SyncSphere – Real-Time Communication App

**Connect. Collaborate. Create.**

## About the Project

SyncSphere is a web-based real-time communication platform designed to help users connect and collaborate through meeting rooms, messaging, file sharing, and browser-based media controls.

## Features

- User Registration and Login
- User Logout
- Meeting Room Creation
- Join Meeting Rooms
- Real-Time Chat
- File Upload and Sharing
- Camera Access
- Microphone ON/OFF
- Screen Sharing
- Leave Video Meeting

## Technologies Used

### Frontend
- HTML
- CSS
- JavaScript

### Backend
- Node.js
- Express.js
- Socket.IO

### Database
- SQLite

### Other Packages
- bcrypt
- JSON Web Token (JWT)
- Multer
- Nodemon

## Project Structure

```text
CodeAlpha_SyncSphere/
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── script.js
├── backend/
│   ├── server.js
│   └── database.js
├── uploads/
├── package.json
└── README.md
```

## Installation and Setup

1. Clone or download this repository.
2. Open the project folder in VS Code.
3. Install dependencies:

```bash
npm install
```

4. Start the server:

```bash
npx nodemon backend/server.js
```

5. Open your browser and visit:

```text
http://localhost:5000
```

## Future Improvements

- WebRTC-based multi-user video calling
- Secure authentication and protected API routes
- Improved meeting management
- Enhanced user interface

## Internship Project

Developed as part of the CodeAlpha Full Stack Development Internship