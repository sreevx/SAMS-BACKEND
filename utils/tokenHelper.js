const { v4: uuidv4 } = require('uuid');

const rotateToken = async (session) => {
  session.tokenHistory.push(session.currentToken);
  if (session.tokenHistory.length > 3) {
    session.tokenHistory.shift();
  }
  session.currentToken = uuidv4();
  session.tokenExpiresAt = new Date(Date.now() + 5 * 60 * 1000);
  await session.save();
  return session;
};

module.exports = rotateToken;