// Removes the contents of the given DOM element (equivalent to elem.innerHTML = '' but faster)
function emptyDOM (elem){
    while (elem.firstChild) elem.removeChild(elem.firstChild);
}

// Creates a DOM element from the given HTML string
function createDOM (htmlString){
    let template = document.createElement('template');
    template.innerHTML = htmlString.trim();
    return template.content.firstChild;
}

// Infinite scroll
function* makeConversationLoader(room) {
    let last_timestamp = room.creation_timestamp;
    let conversation = {};

    while (conversation !== null) {
        room.canLoadConversation = false;

        yield Service.getLastConversation(room.id, last_timestamp).then(conv => {
            if (conv !== null) {
                last_timestamp = conv.timestamp;
                room.addConversation(conv);
                room.canLoadConversation = true;
            }
            conversation = conv;
        });
    }
}

var indexPage = `<div class="content">
          <ul class="room-list">
          </ul>
          <div class="page-control">
            <input type="text" placeholder="Room Title">
            <button>Create Room</button>
          </div>
        </div>`;

var chatPage = `<div class="content">
          <h4 class="room-name">ROOM 1234</h4>
          <div class="message-list">
            <div class="message">
              <span class="message-user">User1</span>
              <span class="message-text">Hello</span>
            </div>
            <div class="message my-message">
              <span class="message-user">User</span>
              <span class="message-text">(Some reply)</span>
            </div>
          </div>
          <div class="page-control">
            <textarea placeholder="Text here..."></textarea>
            <button>Send</button>
          </div>
        </div>`;

var profilePage = `<div class="content">
          <div class="profile-form">
              <!-- FORM FIELD 1 -->
              <div class="form-field">
                  <label>Username</label>
                  <input type="text">
              </div>

              <!-- FORM FIELD 2 -->
              <div class="form-field">
                  <label>Password</label>
                  <input type="password">
              </div>

              <!-- FORM FIELD 3 -->
              <div class="form-field">
                  <label>Avatar Image</label>
                  <input type="file">
              </div>
          </div>
          <div class="page-control">
              <button>Save</button>
          </div>
        </div>`;

const profile = {username: "Alice"};

// Object for client-server interaction
const Service = {};
Service.origin = window.location.origin;

Service.getAllRooms = function() {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        const url = Service.origin + "/chat";
        xhr.open("GET", url);

        xhr.onload = () => {
            if (xhr.status == 200) {    
                // Success
                const msg = JSON.parse(xhr.responseText);   
                resolve(msg);
            } else {                                        
                // Server side err
                const msg = JSON.parse(xhr.responseText);
                const e_msg = new Error(msg);               
                reject(e_msg);
                console.log("ERROR - Server-side: getAllRooms failed");
            }
        };

        xhr.onerror = function() {                            
            // Client side err
            const e_msg = new Error("ERROR: CLient-side: getAllRooms failed");
            reject(e_msg);
        };
        
        xhr.send();
    });
}

Service.addRoom = function(data) {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        const url = Service.origin + "/chat";

        // Async POST request
        xhr.open("POST", url, true);
        xhr.setRequestHeader("Content-Type", "application/json");

        xhr.onload = () => {
            if (xhr.status == 200) {
                // Success
                const response_msg = JSON.parse(xhr.responseText);
                resolve(response_msg);
            }
            else {
                // Server side error
                const err_msg = JSON.parse(xhr.responseText);
                reject(new Error(err_msg));
                console.log("ERROR - Server-side: addRoom failed");
            }
        };

        // Client side error
        xhr.onerror = function() {                         
            reject(new Error("ERROR - Client-side: addRoom failed"));
        };

        xhr.send(JSON.stringify(data));
    });
}

Service.getLastConversation = function(roomId, before) {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        const url = Service.origin + `/chat/${roomId}/messages?before=` + before;
        xhr.open("GET", url);

        xhr.onload = () => {
            if (xhr.status == 200) {    
                // Success
                const msg = JSON.parse(xhr.responseText);   
                resolve(msg);
            } else {                                        
                // Server side err
                const msg = JSON.parse(xhr.responseText);
                const e_msg = new Error(msg);               
                reject(e_msg);
                console.log("ERROR - Server-side: getLastConversation failed");
            }
        };
        
        xhr.send();
    });
}

class LobbyView {
    constructor(lobby) {
        this.lobby = lobby;
        var indexDOM = createDOM(indexPage);
        this.elem = indexDOM;

        this.listElem = this.elem.querySelector("ul.room-list");
        this.inputElem = this.elem.querySelector("input");
        this.buttonElem = this.elem.querySelector("button");

        this.redrawList();

        // Create new room button
        this.buttonElem.addEventListener("click", () => {
            const name = this.inputElem.value;
            if (!name) return;

            var data = {name: name, image: "assets/minecraft.jpg"};
            Service.addRoom(data)
                .then((room) => { this.lobby.addRoom(room._id, room.name, room.image); })
                .catch((err) => { return err; });

            this.inputElem.value = "";
        });

        this.lobby.onNewRoom = (room) => {
            // Basically the same as redrawList, but we don't draw everything
            const rootItem = createDOM(`
                <li>
                    <a href="#/chat/${room.id}">
                        <img class="chat-img" src="${room.image}">
                        <span class="chat-name">${room.name}</span>
                    </a>
                </li>
            `);

            this.listElem.appendChild(rootItem);
        }
    }

    redrawList() {
        emptyDOM(this.listElem);
        for(const room of Object.values(this.lobby.rooms)) {
            const rootItem = createDOM(`
                <li>
                    <a href="#/chat/${room.id}">
                        <img class="chat-img" src="${room.image}">
                        <span class="chat-name">${room.name}</span>
                    </a>
                </li>
            `);

            this.listElem.appendChild(rootItem);
        }
    }
}

class ChatView {
    constructor(socket) {
        var chatDOM = createDOM(chatPage);
        this.elem = chatDOM;
        this.socket = socket;

        this.titleElem = this.elem.querySelector("h4");
        this.chatElem = this.elem.querySelector(".message-list");
        this.inputElem = this.elem.querySelector("textarea");
        this.buttonElem = this.elem.querySelector("button");

        this.room = null;
        this.buttonElem.addEventListener("click", () => {
            this.sendMessage();
        });
        
        this.inputElem.addEventListener("keyup", (event) => {
            if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();     // prevent creation of new line
                this.sendMessage();
            }
        });

        this.chatElem.addEventListener("wheel", (event) => {
            if (this.chatElem.scrollTop === 0 && event.deltaY < 0 && this.room.canLoadConversation) {
                this.room.getLastConversation.next();
            }
        });
    }

    sendMessage() {
        if (!this.room) return;

        const text = this.inputElem.value;
        this.room.addMessage(profile.username, text);
        this.inputElem.value = "";

        const socketMsg = {
            roomId: this.room.id,
            username: profile.username,
            text: text
        };

        this.socket.send(JSON.stringify(socketMsg));
    }

    setRoom(room) {
        this.room = room;
        this.titleElem.textContent = room.name;
        emptyDOM(this.chatElem);

        for (const message of room.messages) {
            this.chatElem.appendChild(this.createMessageBox(message));
        }

        room.onNewMessage = (message) => {
            this.chatElem.appendChild(this.createMessageBox(message));
        }

        room.onFetchConversation = (conversation) => {
            var hb = this.chatElem.scrollHeight;
            
            for (let i = conversation.messages.length - 1; i >= 0; i--) {
                this.chatElem.prepend(this.createMessageBox(conversation.messages[i]));
            }


            
            var ha = this.chatElem.scrollHeight;
            this.chatElem.scrollTop = ha - hb;
        }
    }

    createMessageBox(message) {
        const mine = (message.username === profile.username);
        return createDOM(`
            <div class="message ${mine ? "my-message" : ""}">
                <span class="message-user">${message.username}</span>
                <span class="message-text">${message.text}</span>
            </div>
        `);
    }
}

class ProfileView {
    constructor() {
        var profileDOM = createDOM(profilePage);
        this.elem = profileDOM;
    }
}

class Message {
    constructor(username, text) {
        // Assumes username and text are valid
        this.username = username;
        this.text = text;
    }
}

class Room {
    constructor(id, name, image, messages) {
        this.id = id;
        this.name = name;
        this.creation_timestamp = Date.now();

        if (image === undefined) {
            this.image = "assets/everyone-icon.png";
        }
        else {
            this.image = image;
        }

        if (messages === undefined) {
            this.messages = [];
        }
        else {
            this.messages = messages;
        }

        this.getLastConversation = makeConversationLoader(this);
        this.canLoadConversation = true;
    }

    addMessage(username, text) {
        if (text.length == 0 || text.trim() === "") return;
        
        // Valid text message
        var message = new Message(username, text);
        this.messages.push(message);

        if (typeof this.onNewMessage === "function") {
            this.onNewMessage(message);
        }
    }

    addConversation(conversation) {
        this.messages = conversation.messages.concat(this.messages);
        if (typeof this.onFetchConversation === "function") {
            this.onFetchConversation(conversation);
        }
    }
}

class Lobby {
    constructor() {
        // var numRooms = 4;
        this.rooms = {};

        // for (let id = 0; id < numRooms; id++) {
        //     // Default the image and messages fields
        //     const roomId = "room-" + id;
        //     this.rooms[roomId] = new Room(roomId, "Room " + id);
        // }
    }

    getRoom(roomId) {
        return this.rooms[roomId];
    }

    addRoom(id, name, image, messages) {
        var room = new Room(id, name, image, messages);
        this.rooms[room.id] = room;

        if (typeof this.onNewRoom === "function"){
            this.onNewRoom(room);
        }
    }
}

// Handle window loading
function main() {
    // Websocket
    var socketURL = "ws://localhost:8000";
    var socket = new WebSocket(socketURL);

    socket.addEventListener("message", (event) => {
        let msg = JSON.parse(event.data);
        let roomId = msg.roomId;
        let username = msg.username;
        let text = msg.text;

        let room = lobby.getRoom(roomId);
        room.addMessage(username, text);
    });

    var lobby = new Lobby();

    var lobbyView = new LobbyView(lobby);
    var chatView = new ChatView(socket);
    var profileView = new ProfileView();

    lobbyView.redrawList();

    function renderRoute() {
        const hash = window.location.hash;
        const parts = hash.replace(/^#\//, "").split("/"); // removes the #/ at the beginning of URL
        const page = parts[0];

        const contentContainer = document.getElementById("page-view");
        emptyDOM(contentContainer);

        if (page === "") {
            contentContainer.appendChild(lobbyView.elem);

        } else if (page === "chat") {
            const roomId = parts[1];
            const room = lobby.getRoom(roomId);

            if (!room) {
                console.log("Invalid room:", roomId);
                return;
            }

            chatView.setRoom(room);
            contentContainer.appendChild(chatView.elem);

        } else if (page === "profile") {
            contentContainer.appendChild(profileView.elem);

        } else {
            console.log("Invalid page.");
        }
    }

    function refreshLobby() {
        Service.getAllRooms().then((roomsList) => {
            for (let room of roomsList) {
                if (room._id in lobby.rooms) {
                    var cur_room = lobby.rooms[room._id];
                    
                    cur_room.name = room.name;
                    cur_room.image = room.image;
                    cur_room.messages = room.messages;
                } else {
                    lobby.addRoom(room._id, room.name, room.image, room.messages);
                }
            }
        });
    }
    
    renderRoute();
    refreshLobby();

    setInterval(refreshLobby, 5000);
    window.addEventListener("popstate", renderRoute);

    // Expose code for testing
    cpen322.export(arguments.callee, { 
        refreshLobby,
        makeConversationLoader,
        socket,
        lobby, lobbyView, chatView, profileView
    });
}

window.addEventListener("load", main);