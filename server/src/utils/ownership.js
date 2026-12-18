const { AppError } = require('./errors');

/**
 * Fetches a document by ID and verifies ownership against `ownerId`.
 * Throws 404 if missing and 403 if owned by another user.
 */
async function findOwnedRecord(Model, id, ownerId, resourceName, ownerField = 'userId') {
  const record = await Model.findById(id);
  if (!record) {
    throw new AppError(`${resourceName} not found.`, 404);
  }
  if (String(record[ownerField]) !== String(ownerId)) {
    throw new AppError(`Access denied. You do not own this ${resourceName.toLowerCase()}.`, 403);
  }
  return record;
}

module.exports = { findOwnedRecord };
