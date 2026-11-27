// SyncSphere - Meeting Management

async function createMeeting() {
    try {
        const response = await fetch("/api/meetings", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Meeting creation failed");
        }

        alert("Meeting created successfully!\nRoom ID: " + data.roomId);

        console.log("Created Room:", data.roomId);

    } catch (error) {
        alert("Error: " + error.message);
        console.error(error);
    }
}

async function joinMeeting() {
    const roomId = prompt("Enter your SyncSphere Room ID:");

    if (!roomId) return;

    try {
        const response = await fetch(
            "/api/meetings/" + encodeURIComponent(roomId.trim())
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Meeting not found");
        }

        alert("Meeting found successfully!\nRoom ID: " + roomId);

        console.log("Joined meeting:", data);

    } catch (error) {
        alert("Error: " + error.message);
        console.error(error);
    }
}


// ==============================
// SYNCSHPERE LIVE CHAT
// ==============================

let chatSocket = null;
let currentRoom = "";
let currentUsername = "";

function connectChat() {
    currentUsername = document.getElementById("username").value.trim();
    currentRoom = document.getElementById("roomId").value.trim();

    if (!currentUsername || !currentRoom) {
        alert("Please enter your username and Room ID.");
        return;
    }

    if (chatSocket) {
        chatSocket.disconnect();
    }

    chatSocket = io();

    chatSocket.on("room-joined", () => {
        alert("Successfully connected to chat!");
    });

    chatSocket.on("room-error", (message) => {
        alert("Room error: " + message);
    });

    chatSocket.on("chat-message", (data) => {
        const messages = document.getElementById("chatMessages");
        const messageElement = document.createElement("p");

        messageElement.textContent =
            data.username + ": " + data.message;

        messages.appendChild(messageElement);
    });

    chatSocket.emit("join-room", currentRoom);
}

function sendMessage() {
    const input = document.getElementById("messageInput");
    const message = input.value.trim();

    if (!chatSocket || !currentRoom || !message) {
        alert("Join a meeting and enter a message first.");
        return;
    }

    chatSocket.emit("chat-message", {
        roomId: currentRoom,
        username: currentUsername,
        message: message
    });

    input.value = "";
}


// ==============================
// SYNCSHPERE FILE SHARING
// ==============================

async function uploadFile() {
    const roomId = document.getElementById("fileRoomId").value.trim();
    const fileInput = document.getElementById("sharedFile");
    const status = document.getElementById("uploadStatus");

    if (!roomId) {
        alert("Please enter your Meeting Room ID.");
        return;
    }

    if (!fileInput.files.length) {
        alert("Please select a file.");
        return;
    }

    const formData = new FormData();
    formData.append("file", fileInput.files[0]);

    status.textContent = "Uploading file...";

    try {
        const response = await fetch(
            "/api/upload/" + encodeURIComponent(roomId),
            {
                method: "POST",
                body: formData
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Upload failed");
        }

        status.textContent =
            "File uploaded successfully: " + data.file.name;

        fileInput.value = "";

    } catch (error) {
        status.textContent = "Error: " + error.message;
    }
}
// SyncSphere Login Demo

function loginUser() {
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;
    const message = document.getElementById("loginMessage");

    if (!email || !password) {
        message.textContent = "Please enter email and password.";
        return;
    }

    if (!document.getElementById("loginEmail").checkValidity()) {
        message.textContent = "Please enter a valid email.";
        return;
    }

    document.getElementById("loginPage").style.display = "none";
    document.getElementById("dashboard").style.display = "flex";
}
// ==============================
// SYNCSHPERE AUTHENTICATION
// ==============================

function showLogin() {
    document.getElementById("registerPage").style.display = "none";
    document.getElementById("loginPage").style.display = "flex";
}

function showRegister() {
    document.getElementById("loginPage").style.display = "none";
    document.getElementById("registerPage").style.display = "flex";
}

// REGISTER USER
async function registerUser() {
    const username = document.getElementById("registerUsername").value.trim();
    const email = document.getElementById("registerEmail").value.trim();
    const password = document.getElementById("registerPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    const message = document.getElementById("registerMessage");

    if (!username || !email || !password || !confirmPassword) {
        message.textContent = "Please fill in all fields.";
        return;
    }

    if (password !== confirmPassword) {
        message.textContent = "Passwords do not match.";
        return;
    }

    message.textContent = "Creating your account...";

    try {
        const response = await fetch("/api/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                username,
                email,
                password
            })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Registration failed.");
        }

        alert("Registration successful! Please login.");

        document.getElementById("loginEmail").value = email;
        document.getElementById("registerUsername").value = "";
        document.getElementById("registerEmail").value = "";
        document.getElementById("registerPassword").value = "";
        document.getElementById("confirmPassword").value = "";

        message.textContent = "";
        showLogin();

    } catch (error) {
        message.textContent = error.message;
    }
}

// LOGIN USER
async function loginUser() {
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;
    const message = document.getElementById("loginMessage");

    if (!email || !password) {
        message.textContent = "Please enter email and password.";
        return;
    }

    message.textContent = "Checking your account...";

    try {
        const response = await fetch("/api/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email,
                password
            })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Login failed.");
        }

        document.getElementById("loginPage").style.display = "none";
        document.getElementById("dashboard").style.display = "flex";

        document.getElementById("sidebarUsername").textContent =
            data.user.username;

        document.getElementById("username").value =
            data.user.username;

        document.getElementById("loginPassword").value = "";
        message.textContent = "";

        alert("Welcome to SyncSphere, " + data.user.username + "!");

    } catch (error) {
        message.textContent = error.message;
    }
}
function logoutUser() {
    const confirmLogout = confirm("Are you sure you want to logout?");

    if (!confirmLogout) return;

    document.getElementById("dashboard").style.display = "none";
    document.getElementById("loginPage").style.display = "flex";

    document.getElementById("loginEmail").value = "";
    document.getElementById("loginPassword").value = "";

    if (chatSocket) {
        chatSocket.disconnect();
        chatSocket = null;
    }

    currentRoom = "";
    currentUsername = "";
}
// VIDEO MEETING CONTROLS

let localStream = null;
let screenStream = null;
let microphoneEnabled = true;

// Start camera and microphone
async function startCamera() {
    try {
        localStream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: true
        });

        document.getElementById("localVideo").srcObject = localStream;

        microphoneEnabled = true;
        document.getElementById("videoStatus").textContent =
            "Camera and microphone are ON.";

    } catch (error) {
        console.error(error);
        document.getElementById("videoStatus").textContent =
            "Camera access failed. Check browser permissions.";
    }
}

// Turn microphone ON/OFF
function toggleMicrophone() {
    if (!localStream) {
        document.getElementById("videoStatus").textContent =
            "Please start the camera first.";
        return;
    }

    microphoneEnabled = !microphoneEnabled;

    localStream.getAudioTracks().forEach(track => {
        track.enabled = microphoneEnabled;
    });

    document.getElementById("videoStatus").textContent =
        microphoneEnabled ? "Microphone is ON." : "Microphone is OFF.";
}
// SCREEN SHARING
async function toggleScreenShare() {
    try {
        if (!localStream) {
            document.getElementById("videoStatus").textContent =
                "Please start the camera first.";
            return;
        }

        screenStream = await navigator.mediaDevices.getDisplayMedia({
            video: true
        });

        document.getElementById("localVideo").srcObject = screenStream;

        document.getElementById("videoStatus").textContent =
            "Screen sharing is ON.";

        screenStream.getVideoTracks()[0].onended = () => {
            document.getElementById("localVideo").srcObject = localStream;
            screenStream = null;
            document.getElementById("videoStatus").textContent =
                "Screen sharing stopped.";
        };

    } catch (error) {
        console.error(error);
        document.getElementById("videoStatus").textContent =
            "Screen sharing cancelled or unavailable.";
    }
}
// LEAVE VIDEO MEETING
function leaveVideoMeeting() {

    if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
        localStream = null;
    }

    if (screenStream) {
        screenStream.getTracks().forEach(track => track.stop());
        screenStream = null;
    }

    document.getElementById("localVideo").srcObject = null;
    document.getElementById("remoteVideo").srcObject = null;

    microphoneEnabled = true;

    document.getElementById("videoStatus").textContent =
        "You have left the video meeting.";
}