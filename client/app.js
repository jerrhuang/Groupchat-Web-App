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
    constructor() {
        var indexDOM = createDOM(indexPage);
        Object.assign(elem, indexDOM);
    }
}

class ChatView {
    constructor() {
        var chatDOM = createDOM(chatPage);
        Object.assign(elem, chatDom);
    }
}

// Handle window loading
function main() {
    function renderRoute() {
        var url = window.location.hash;
        console.log("Current page: " + url);

        var contentContainer = document.getElementById("page-view");
        emptyDOM(contentContainer);

        // Fill in the DOM depending on the page
        if (url == "") {
            contentContainer.appendChild(createDOM(indexPage));
        }
        else if (url == "#/chat") {
            contentContainer.appendChild(createDOM(chatPage));
        }
        else if (url == "#/profile") {
            contentContainer.appendChild(createDOM(profilePage));
        }
        else {
            console.log("Invalid page.");
        }
    }

    renderRoute();

    window.addEventListener("popstate", renderRoute);
}

window.addEventListener("load", main);