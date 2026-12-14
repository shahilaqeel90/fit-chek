const jwt = require('jsonwebtoken');

function createAuthMiddleware(secret) {
  return function authenticate(req, res, next) {
    const authorization = req.get('authorization') || '';
    const [scheme, token] = authorization.split(' ');
    if (scheme !== 'Bearer' || !token) {
      return res.status(401).json({ message: 'A valid Bearer token is required.' });
    }

    try {
      const payload = jwt.verify(token, secret);
      const userId = Number(payload.sub);
      if (!Number.isSafeInteger(userId) || userId < 1) {
        return res.status(401).json({ message: 'The authentication token is invalid or expired.' });
      }
      const user = req.app.locals.db.prepare('SELECT id FROM users WHERE id = ?').get(userId);
      if (!user) {
        return res.status(401).json({ message: 'The authentication token is invalid or expired.' });
      }
      req.userId = userId;
      return next();
    } catch {
      return res.status(401).json({ message: 'The authentication token is invalid or expired.' });
    }
  };
}

module.exports = { createAuthMiddleware };
