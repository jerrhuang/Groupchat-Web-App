const cpen322 = require('./cpen322-tester.js');

const path = require('path');
const fs = require('fs');
const express = require('express');

function logRequest(req, res, next){
	console.log(`${new Date()}  ${req.ip} : ${req.method} ${req.path}`);
	next();
}

const host = 'localhost';
const port = 3000;
const clientApp = path.join(__dirname, 'client');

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

var chatrooms = [
	{id: "room-0", name:"Room 0", image: "/assets/everyone-icon.png"}, 
	{id: "room-1", name:"Room 1", image: "/assets/everyone-icon.png"},
	{id: "room-2", name:"Room 2", image: "/assets/everyone-icon.png"},
	{id: "room-3", name:"Room 3", image: "/assets/everyone-icon.png"}
];

var messages = {
	"room-0": [],
	"room-1": [],
	"room-2": [],
	"room-3": []
};

app.route('/chat')
	.get(function(request, response) {
		const all_rooms = [];
		for (var room of chatrooms) {
			let result = {};
			result.id = room.id;
			result.name = room.name;
			result.image = room.image;
			result.messages = messages[room.id];
			all_rooms.push(result);
		}

		response.status(200).json(all_rooms);
		return all_rooms;
	})
	.post(function(request, response) {
		const data = request.body;

		if (!data.hasOwnProperty('name') || data.name === "") {
			response.status(400).send({ error: "Data does not have a name field" });
		}
		else {
			var room_id = "room-" + Date.now();
			var newroom = {id: room_id, name: data.name, image: data.image};
			chatrooms.push(newroom);
			messages[room_id.toString()] = [];

			response.status(200).json(newroom);
			return newroom;
		}
	})

cpen322.connect('https://ubc-cpen-322.github.io/obfuscated/test-a3-server.js');
cpen322.export(__filename, { app, chatrooms, messages });