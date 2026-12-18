/**
 * Applies consistent Mongoose JSON/Object serialization across models:
 * - Maps MongoDB `_id` to string `id`
 * - Removes internal `__v`
 * - Strips sensitive fields (e.g., `password`) when configured
 */
function applyStandardTransform(schema, options = {}) {
  const { stripFields = [] } = options;

  const transform = (_doc, ret) => {
    if (ret._id !== undefined) {
      ret.id = String(ret._id);
      delete ret._id;
    }
    delete ret.__v;
    for (const field of stripFields) {
      delete ret[field];
    }
    return ret;
  };

  schema.set('toJSON', { virtuals: true, transform });
  schema.set('toObject', { virtuals: true, transform });
}

module.exports = { applyStandardTransform };
