const { MongoClient, ObjectId } = require('mongodb');	// require the mongodb driver

/**
 * Database wraps a mongoDB connection to provide a higher-level abstraction layer
 * for manipulating the objects in our cpen322 app.
 */
function Database(mongoUrl, dbName){
	if (!(this instanceof Database)) return new Database(mongoUrl, dbName);
	this.connected = new Promise((resolve, reject) => {
		MongoClient.connect(mongoUrl)
		.then(client => {
			console.log(`[MongoClient] Connected to ${mongoUrl}/${dbName}`);
			resolve(client.db(dbName));
		})
		.catch(err => reject(err));
	});

	this.status = () => this.connected.then(
		db => ({ error: null, url: mongoUrl, db: dbName }),
		err => ({ error: err })
	);
}

Database.prototype.getRooms = function(){
	return this.connected.then(db => {
        return db.collection('chatrooms').find().toArray();
    });
}

Database.prototype.getRoom = function(room_id){
	return this.connected.then(db => {
		if (ObjectId.isValid(room_id)) {
			var object_id = new ObjectId(room_id);

			return db.collection('chatrooms').findOne({_id: object_id}).then(room => {
				if (room) return room;

				return db.collection('chatrooms').findOne({_id: room_id});
			});
		}
		else {
			return db.collection('chatrooms').findOne({_id: room_id});
		}
    });
}

Database.prototype.addRoom = function(room){
	return this.connected.then(db => {
		if (!room.name) {
			throw new Error("Room object must have a name");
		}
		return db.collection('chatrooms').insertOne(room).then(res => {
			if (!room._id) {
				room._id = res.insertedId;
			}
			return room;
		});
	});
}

// Conversation = {
//     "_id": ObjectId(String),
//     "room_id": String,
//     "timestamp": Number,
//     "messages": [ Message, Message, Message, ... ]
// }

Database.prototype.getLastConversation = function(room_id, before){
	return this.connected.then(db => {
		if (!before) {
			before = Date.now();
		}

		var query = {room_id: room_id, timestamp: {$lt: before}};
		var all_timestamps = db.collection('conversations').find(query).sort({timestamp: -1});
		return all_timestamps.limit(1).toArray().then(res => {
			if (res.length > 0) {
				return res[0];
			}
			else {
				return null;
			}
		});
    });
}

Database.prototype.addConversation = function(conversation){
	return this.connected.then(db => {
		if (!conversation.room_id || !conversation.timestamp || !conversation.messages) {
			throw new Error("Conversation object is missing 1 or more fields");
		}
		return db.collection('conversations').insertOne(conversation).then(res => {
			if (!conversation._id) {
				conversation._id = res.insertedId;
			}
			return conversation;
		});
	});
}

module.exports = Database;
