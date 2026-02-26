const { MongoClient, ObjectId } = require('mongodb');	// require the mongodb driver

/**
 * Database wraps a mongoDB connection to provide a higher-level abstraction layer
 * for manipulating the objects in our cpen322 app.
 */
function Database(mongoUrl, dbName){
	if (!(this instanceof Database)) return new Database(mongoUrl, dbName);
	this.connected = new Promise((resolve, reject) => {
		// TODO: implement this function
	});
	this.status = () => this.connected.then(
		db => ({ error: null, url: mongoUrl, db: dbName }),
		err => ({ error: err })
	);
}

Database.prototype.getRooms = function(){
	// TODO: implement this function
}

Database.prototype.getRoom = function(room_id){
	// TODO: implement this function
}

Database.prototype.addRoom = function(room){
	// TODO: implement this function
}

Database.prototype.getLastConversation = function(room_id, before){
	// TODO: implement this function
}

Database.prototype.addConversation = function(conversation){
	// TODO: implement this function
}

module.exports = Database;
