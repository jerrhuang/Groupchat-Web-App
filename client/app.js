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

// example usage
var messageBox = createDOM(
    `<div>
        <span>Alice</span>
        <span>Hello World</span>
    </div>`
    );

var indexPage = `<div class="content">
          <ul class="room-list">
            <li>
              <a href="#/chat">
                <img class="chat-img" src="assets/everyone-icon.png" alt="Image of Everyone in CPEN 320 chat">
                <span class="chat-name">Everyone in CPEN 320</span>
              </a>
            </li>
            <li>
              <a href="#/chat">
                <img class="chat-img" src="assets/bibimbap.jpg" alt="Image of Foodies Only chat">
                <span class="chat-name">Foodies Only</span>
              </a>
            </li>
            <li>
              <a href="#/chat">
                <img class="chat-img" src="assets/minecraft.jpg" alt="Image of Gamers Unite chat">
                <span class="chat-name">Gamers Unite</span>
              </a>
            </li>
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


class LobbyView {
    constructor(lobby) {
        this.lobby = lobby;
        var indexDOM = createDOM(indexPage);
        this.elem = indexDOM;

        this.listElem = this.elem.querySelector("ul.room-list");
        this.inputElem = this.elem.querySelector("input");
        this.buttonElem = this.elem.querySelector("button");
    }

    redrawList() {
        emptyDOM(this.listElem);

        // Populate room list dynamically
        
    }
}

class ChatView {
    constructor() {
        var chatDOM = createDOM(chatPage);
        this.elem = chatDOM;

        this.titleElem = this.elem.querySelector("h4");
        this.chatElem = this.elem.querySelector(".message-list");
        this.inputElem = this.elem.querySelector("textarea");
        this.buttonElem = this.elem.querySelector("button");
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
    }

    addMessage(username, text) {
        if (text.length == 0) {
            return;
        }

        var allWhitespaces = true;
        for (let i = 0; i < text.length; i++) {
            if (text[i] != " ") {
                allWhitespaces = false;
                break;
            }
        }

        if (allWhitespaces) return;
        else {
            // Valid text message
            var message = new Message(username, text);
            this.messages.push(message);
        }
    }
}

class Lobby {
    constructor() {
        var numRooms = 4;
        this.rooms = {}

        for (let id = 0; id < numRooms; id++) {
            // Default the image and messages fields
            this.rooms.id = new Room(id, "Room " + id.toString());
        }
    }

    getRoom(roomId) {
        for (const [id, room] of Object.entries(this.rooms)) {
            if (id == roomId) {
                return room;
            }
        }
    }

    addRoom(id, name, image, messages) {
        var room = new Room(id, name, image, messages);
        this.rooms.id = room;
    }
}

// Handle window loading
function main() {
    var lobby = new Lobby();

    var lobbyView = new LobbyView(lobby);
    var chatView = new ChatView();
    var profileView = new ProfileView();

    lobbyView.redrawList();

    function renderRoute() {
        var url = window.location.hash;
        console.log("Current page: " + url);

        var contentContainer = document.getElementById("page-view");
        emptyDOM(contentContainer);

        // Fill in the DOM depending on the page
        if (url == "") {
            contentContainer.appendChild(lobbyView.elem);
        }
        else if (url == "#/chat") {
            contentContainer.appendChild(chatView.elem);
        }
        else if (url == "#/profile") {
            contentContainer.appendChild(profileView.elem);
        }
        else {
            console.log("Invalid page.");
        }
    }

    renderRoute();
    window.addEventListener("popstate", renderRoute);
}

window.addEventListener("load", main);