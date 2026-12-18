// Generates a bcrypt hash for creating an admin user.
// Usage: node generate-hash.js "<your-password>"
const bcrypt = require('bcryptjs');

const password = process.argv[2];
if (!password) {
  console.error('Usage: node generate-hash.js "<password>"');
  process.exit(1);
}

console.log(bcrypt.hashSync(password, 10));
