const path = require('path');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'glycotrack-jest-test-secret-key';
process.env.CLIENT_URL = 'http://localhost:3000';
process.env.MONGOMS_DOWNLOAD_DIR = path.resolve(__dirname, '../.cache/mongodb-memory-server');
