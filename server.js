const cpen322 = require('./cpen322-tester.js');

const path = require('path');
const fs = require('fs');
const express = require('express');
const ws = require('ws');
var Database = require('./Database.js');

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

// express app
let app = express();

app.use(express.json()) 						// to parse application/json
app.use(express.urlencoded({ extended: true })) // to parse application/x-www-form-urlencoded
app.use(logRequest);							// logging for debug

// serve static files (client-side)
app.use('/', express.static(clientApp, { extensions: ['html'] }));
app.listen(port, () => {
	console.log(`${new Date()}  App Started. Listening on ${host}:${port}, serving ${clientApp}`);
});

// Initialize messages
var messages = {};
db.getRooms().then(rooms => {
    for (var room of rooms) {
        messages[room._id] = [];
    }
});

app.route('/chat')
	.get(function(request, response) {
		var all_rooms = [];

		db.getRooms().then(rooms => {
			for (var room of rooms) {
				var result = {};
				result.id = room._id;
				result.name = room.name;
				result.image = room.image;
				result.messages = messages[room._id];
				all_rooms.push(result);
			}

			response.status(200).json(all_rooms);
			return all_rooms;
		}).catch(function() {
			response.status(400).json("Server failed to get all rooms");
		});
	})
	.post(function(request, response) {
		const data = request.body;

		if (!data.hasOwnProperty('name') || data.name === "") {
			response.status(400).json("Data does not have a name field");
		}
		else {
			var newroom = {name: data.name, image: data.image};

			db.addRoom(newroom).then(room => {
				messages[room._id.toString()] = [];
				response.status(200).json(room);
				return room;
			});
		}
	})

app.get('/chat/:room_id', (request, response) => {
	var id = request.params.room_id;

	db.getRoom(id).then(room => {
		response.status(200).json(room);
	}).catch(function() {
		response.status(404).json(`Room ${id} was not found`);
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
	});
});

cpen322.connect('https://ubc-cpen-322.github.io/obfuscated/test-a4-server.js');
cpen322.export(__filename, { app, messages, broker, db });