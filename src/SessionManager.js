const crypto = require('crypto');

class SessionError extends Error {};

function SessionManager (){
	// default session length - you might want to set this to something small during development
	const CookieMaxAgeMs = 600000;

	// keeping the session data inside a closure to keep them protected
	const sessions = {};

	setInterval(() => {
		let now = Date.now();
		Object.keys(sessions).forEach(key => {
			if (sessions[key].expires < now){
				delete sessions[key];
			}
		});
		// console.log(Object.keys(sessions).length + ' active sessions');
	}, 1000);

	// might be worth thinking about why we create these functions
	// as anonymous functions (per each instance) and not as methods
	this.createSession = (res, username, maxAge = CookieMaxAgeMs) => {
		let token = crypto.randomBytes(16).toString('hex');
		let now = Date.now();
		console.log(username + ' - ' + maxAge);
		sessions[token] = {
			username: username,
			created: now,
			expires: now + maxAge
		};
		console.log('New Sign in by ' + username + ', cookie set to = ' + token);
		res.cookie('cpen322-session', token, { maxAge: maxAge });
	};

	this.deleteSession = (req) => {
		if (sessions[req.session]){
			console.log(req.username + ' signing out');
			delete sessions[req.session];
			delete req.session;
			delete req.username;
		}
	};

	this.middleware = (req, res, next) => {
		// parse cookie without using cookie-parser package
		let cookieHeader = req.get('Cookie');
		if (!cookieHeader){
			next(new SessionError('Unauthorized - No Cookie Found'));
			// res.status(401).send('Unauthorized');
			return;
		}

		let cookieValue = SessionManager.getCookie(cookieHeader);

		if (cookieValue && cookieValue in sessions){
			req.session = cookieValue;
			req.username = sessions[cookieValue].username;
			next();
		}
		else {
			// res.status(401);
			next(new SessionError('Unauthorized - Invalid Session Token'));
			// res.status(401).send('Unauthorized');
		}
	};

	// this function is used by the test script, but you won't really need it
	this.getUsername = (token) => ((token in sessions) ? sessions[token].username : null);
};
SessionManager.Error = SessionError;
SessionManager.getCookie = (cookieString, cookieName = 'cpen322-session') => {
	let tokenRow = cookieString.split(';').map(line => line.trim().split('=')).find(row => row[0] === cookieName);
	return tokenRow ? tokenRow[1] : null;
};

module.exports = SessionManager;