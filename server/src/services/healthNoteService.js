const HealthNote = require('../models/HealthNote');
const { findOwnedRecord } = require('../utils/ownership');
const { buildStringDateRangeFilter } = require('../utils/dateRange');

async function getAll(userId, { startDate, endDate, category } = {}) {
  const query = { userId };
  const dateFilter = buildStringDateRangeFilter(startDate, endDate);
  if (dateFilter) query.noteDate = dateFilter;
  if (category) query.category = category;

  return HealthNote.find(query).sort({ noteDate: -1, createdAt: -1 });
}

async function getById(userId, id) {
  return findOwnedRecord(HealthNote, id, userId, 'Health note');
}

async function create(userId, payload) {
  return HealthNote.create({
    userId,
    title: payload.title,
    content: payload.content,
    category: payload.category || 'General',
    noteDate: payload.noteDate || new Date().toISOString().split('T')[0],
  });
}

async function update(userId, id, payload) {
  const note = await findOwnedRecord(HealthNote, id, userId, 'Health note');

  if (payload.title !== undefined) note.title = payload.title;
  if (payload.content !== undefined) note.content = payload.content;
  if (payload.category !== undefined) note.category = payload.category;
  if (payload.noteDate !== undefined) note.noteDate = payload.noteDate;

  await note.save();
  return note;
}

async function remove(userId, id) {
  const note = await findOwnedRecord(HealthNote, id, userId, 'Health note');
  await note.deleteOne();
  return { message: 'Health note deleted successfully.' };
}

module.exports = {
  getAll,
  getById,
  create,
  update,
  remove,
};
