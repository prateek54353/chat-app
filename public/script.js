class ChatApp {
    constructor() {
        this.socket = io();
        this.currentUser = null;
        this.currentRoom = null;
        this.typingTimeout = null;
        
        this.initializeElements();
        this.setupEventListeners();
        this.setupSocketListeners();
        this.loadActiveRooms();
    }
    
    initializeElements() {
        // Login elements
        this.loginScreen = document.getElementById('login-screen');
        this.chatScreen = document.getElementById('chat-screen');
        this.usernameInput = document.getElementById('username-input');
        this.roomInput = document.getElementById('room-input');
        this.joinBtn = document.getElementById('join-btn');
        this.activeRooms = document.getElementById('active-rooms');
        
        // Chat elements
        this.messagesContainer = document.getElementById('messages');
        this.messageInput = document.getElementById('message-input');
        this.sendBtn = document.getElementById('send-btn');
        this.leaveBtn = document.getElementById('leave-btn');
        this.roomName = document.getElementById('room-name');
        this.userCount = document.getElementById('user-count');
        this.usersList = document.getElementById('users-list');
        this.typingIndicator = document.getElementById('typing-indicator');
        this.typingText = document.getElementById('typing-text');
        
        // Private message elements
        this.privateUserSelect = document.getElementById('private-user-select');
        this.privateMessageInput = document.getElementById('private-message-input');
        this.sendPrivateBtn = document.getElementById('send-private-btn');
    }
    
    setupEventListeners() {
        // Login events
        this.joinBtn.addEventListener('click', () => this.joinRoom());
        this.usernameInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.joinRoom();
        });
        this.roomInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.joinRoom();
        });
        
        // Chat events
        this.sendBtn.addEventListener('click', () => this.sendMessage());
        this.leaveBtn.addEventListener('click', () => this.leaveRoom());
        this.messageInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });
        
        // Typing events
        this.messageInput.addEventListener('input', () => this.handleTyping());
        
        // Private message events
        this.sendPrivateBtn.addEventListener('click', () => this.sendPrivateMessage());
        this.privateMessageInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendPrivateMessage();
            }
        });
    }
    
    setupSocketListeners() {
        // Connection events
        this.socket.on('connect', () => {
            console.log('Connected to server');
        });
        
        this.socket.on('disconnect', () => {
            console.log('Disconnected from server');
            this.showSystemMessage('Disconnected from server');
        });
        
        // Room events
        this.socket.on('room-info', (data) => {
            this.currentRoom = data.room;
            this.roomName.textContent = data.room;
            this.userCount.textContent = `${data.users.length} users`;
            this.updateUsersList(data.users);
        });
        
        this.socket.on('user-joined', (data) => {
            this.addMessage(data.message, 'system');
            this.loadActiveRooms();
        });
        
        this.socket.on('user-left', (data) => {
            this.addMessage(data.message, 'system');
            this.loadActiveRooms();
        });
        
        // Message events
        this.socket.on('new-message', (data) => {
            const isOwn = data.username === this.currentUser;
            this.addMessage(data.message, isOwn ? 'own' : 'other', data.username, data.timestamp);
        });
        
        this.socket.on('private-message', (data) => {
            const isOwn = data.from === this.currentUser;
            const message = `[Private] ${data.from}: ${data.message}`;
            this.addMessage(message, isOwn ? 'own' : 'private', data.from, data.timestamp);
        });
        
        // Typing events
        this.socket.on('user-typing', (data) => {
            if (data.username !== this.currentUser) {
                this.showTypingIndicator(data.username);
            }
        });
        
        this.socket.on('user-stop-typing', (data) => {
            if (data.username !== this.currentUser) {
                this.hideTypingIndicator();
            }
        });
        
        // Error events
        this.socket.on('error', (data) => {
            alert(`Error: ${data.message}`);
        });
    }
    
    async loadActiveRooms() {
        try {
            const response = await fetch('/api/rooms');
            const rooms = await response.json();
            this.displayActiveRooms(rooms);
        } catch (error) {
            console.error('Error loading rooms:', error);
        }
    }
    
    displayActiveRooms(rooms) {
        this.activeRooms.innerHTML = '';
        
        if (rooms.length === 0) {
            this.activeRooms.innerHTML = '<p>No active rooms</p>';
            return;
        }
        
        rooms.forEach(room => {
            const roomElement = document.createElement('div');
            roomElement.className = 'room-item';
            roomElement.innerHTML = `
                <strong>${room.name}</strong>
                <span>${room.userCount} users</span>
            `;
            roomElement.addEventListener('click', () => {
                this.roomInput.value = room.name;
            });
            this.activeRooms.appendChild(roomElement);
        });
    }
    
    joinRoom() {
        const username = this.usernameInput.value.trim();
        const room = this.roomInput.value.trim();
        
        if (!username || !room) {
            alert('Please enter both username and room name');
            return;
        }
        
        this.currentUser = username;
        this.socket.emit('join-room', { username, room });
        
        this.showChatScreen();
    }
    
    showChatScreen() {
        this.loginScreen.classList.add('hidden');
        this.chatScreen.classList.remove('hidden');
        this.messageInput.focus();
    }
    
    showLoginScreen() {
        this.chatScreen.classList.add('hidden');
        this.loginScreen.classList.remove('hidden');
        this.currentUser = null;
        this.currentRoom = null;
        this.messagesContainer.innerHTML = '';
        this.usersList.innerHTML = '';
    }
    
    sendMessage() {
        const message = this.messageInput.value.trim();
        if (!message || !this.currentRoom) return;
        
        this.socket.emit('send-message', {
            message,
            room: this.currentRoom
        });
        
        this.messageInput.value = '';
        this.hideTypingIndicator();
    }
    
    sendPrivateMessage() {
        const to = this.privateUserSelect.value;
        const message = this.privateMessageInput.value.trim();
        
        if (!to || !message) {
            alert('Please select a user and enter a message');
            return;
        }
        
        this.socket.emit('private-message', { to, message });
        this.privateMessageInput.value = '';
    }
    
    leaveRoom() {
        this.socket.emit('disconnect');
        this.showLoginScreen();
    }
    
    handleTyping() {
        if (!this.currentRoom) return;
        
        this.socket.emit('typing', { room: this.currentRoom });
        
        clearTimeout(this.typingTimeout);
        this.typingTimeout = setTimeout(() => {
            this.socket.emit('stop-typing', { room: this.currentRoom });
        }, 1000);
    }
    
    showTypingIndicator(username) {
        this.typingText.textContent = `${username} is typing...`;
        this.typingIndicator.classList.remove('hidden');
        
        setTimeout(() => {
            this.hideTypingIndicator();
        }, 3000);
    }
    
    hideTypingIndicator() {
        this.typingIndicator.classList.add('hidden');
    }
    
    addMessage(message, type, username = '', timestamp = '') {
        const messageElement = document.createElement('div');
        messageElement.className = `message ${type}`;
        
        const time = timestamp ? new Date(timestamp).toLocaleTimeString() : new Date().toLocaleTimeString();
        
        if (type === 'system') {
            messageElement.innerHTML = `
                <div class="message-content">${message}</div>
            `;
        } else {
            messageElement.innerHTML = `
                <div class="message-header">
                    <span>${username}</span>
                    <span>${time}</span>
                </div>
                <div class="message-content">${message}</div>
            `;
        }
        
        this.messagesContainer.appendChild(messageElement);
        this.scrollToBottom();
    }
    
    showSystemMessage(message) {
        this.addMessage(message, 'system');
    }
    
    updateUsersList(users) {
        this.usersList.innerHTML = '';
        this.privateUserSelect.innerHTML = '<option value="">Select user...</option>';
        
        users.forEach(user => {
            if (user !== this.currentUser) {
                // Add to users list
                const userElement = document.createElement('div');
                userElement.className = 'user-item';
                userElement.textContent = user;
                this.usersList.appendChild(userElement);
                
                // Add to private message select
                const option = document.createElement('option');
                option.value = user;
                option.textContent = user;
                this.privateUserSelect.appendChild(option);
            }
        });
    }
    
    scrollToBottom() {
        this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
    }
}

// Initialize the chat app when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new ChatApp();
});
