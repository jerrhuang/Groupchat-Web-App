const cpen322 = require('./cpen322-tester.js');

const path = require('path');
const fs = require('fs');
const express = require('express');
const ws = require('ws');
var Database = require('./Database.js');
var SessionManager = require("./SessionManager.js");
const crypto = require('crypto');

function logRequest(req, res, next){
	console.log(`${new Date()}  ${req.ip} : ${req.method} ${req.path}`);
	next();
}

const host = 'localhost';
const port = 3000;
const clientApp = path.join(__dirname, 'client');

// Mongodb
const mongoUrl = "mongodb://localhost:27017";
var db = new Database(mongoUrl, "cpen322-messenger");

// WebSocket server
var broker = new ws.Server({port: 8000});

// User session manager
var sessionManager = new SessionManager();

// express app
let app = express();

app.use(express.json()) 						// to parse application/json
app.use(express.urlencoded({ extended: true })) // to parse application/x-www-form-urlencoded
app.use(logRequest);							// logging for debug

// Messages to include in a conversation
const messageBlockSize = 10;

// Initialize messages
var messages = {};
db.getRooms().then(rooms => {
    for (var room of rooms) {
        messages[room._id] = [];
    }

	// Ensure messages is initialized before endpoints can be reached
	// serve static files (client-side)
	app.use('/', express.static(clientApp, { extensions: ['html'] }));
	app.listen(port, () => {
		console.log(`${new Date()}  App Started. Listening on ${host}:${port}, serving ${clientApp}`);
	});
});

// Helper function to authenticate users
function isCorrectPassword(password, saltedHash) {
	const salt_chars = 20;
	var salt = saltedHash.substring(0, salt_chars);

	var salted_pass = password.concat(salt);
	var hash = crypto.createHash('sha256').update(salted_pass).digest('base64');
	var expected_pass = salt.concat(hash);

	return (expected_pass === saltedHash);
}

app.route('/chat')
	.get(function(request, response) {
		db.getRooms().then(rooms => {
			var all_rooms = [];

			for (var room of rooms) {
				room.messages = messages[room._id];
				all_rooms.push(room);
			}

			response.status(200).json(all_rooms);
			return all_rooms;
		}).catch(function() {
			response.status(400).json("Server failed to get all rooms");
		});
	})
	.post(function(request, response) {
		const data = request.body;

		db.addRoom(data).then(room => {
			messages[room._id.toString()] = [];
			response.status(200).json(room);
			
			return room;
		}).catch(err => {
			// name field was missing when trying to add room
			response.status(400).json(err.message);
		});
	})

app.get('/chat/:room_id', (request, response) => {
	var id = request.params.room_id;

	db.getRoom(id).then(room => {
		if (room != null) {
			response.status(200).json(room);
		}
		else {
			response.status(404).json(`Room ${id} was not found`);
		}
	});
})

app.get('/chat/:room_id/messages', (request, response) => {
	var id = request.params.room_id;
	var before = Number(request.query.before);

	db.getLastConversation(id, before).then(conversation => {
		response.status(200).json(conversation);
	}).catch(err => {
		response.status(400).json(err.message);
	});
})

app.post('/login', (request, response) => {
	var username = request.body.username;
	var password = request.body.password;

	db.getUser(username).then(user => {
		if (user != null) {
			// Check if password is correct
			if (isCorrectPassword(password, user.password)) {
				sessionManager.createSession(response, username);
				response.redirect("/");
				response.json();
			}
			else {
				// Incorrect password. Redirect back to login page
				response.redirect("/login");
				response.json();
			}
		}
		else {
			response.redirect("/login");
			response.json();
		}
	});
})

broker.on('connection', (conn) => {
	console.log("New client connected");

	conn.on('message', (msg) => {
		// Broadcast message to all clients except sender client
		for (var client of broker.clients) {
			if (client != conn && client.readyState === ws.OPEN) {
				client.send(msg.toString());
			}
		}

		// Push message into corresponding slot in messages array
		const msg_obj = JSON.parse(msg);
		const slot = messages[msg_obj.roomId.toString()];
		slot.push({username: msg_obj.username, text: msg_obj.text});

		// Reset message array if we reached message limit
		if (messages[msg_obj.roomId.toString()].length == messageBlockSize) {
			var conversation = {};
			conversation.room_id = msg_obj.roomId;
			conversation.timestamp = Date.now();
			conversation.messages = messages[msg_obj.roomId.toString()];

			db.addConversation(conversation).then(res => {
				messages[msg_obj.roomId.toString()] = [];
			}).catch(err => {
				console.log(err.message);
			});
		}
	});
});

cpen322.connect('https://ubc-cpen-322.github.io/obfuscated/test-a5-server.js');
cpen322.export(__filename, { app, messages, broker, db, messageBlockSize, sessionManager, isCorrectPassword });