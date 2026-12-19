const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    key: { type: String, required: true, uppercase: true, trim: true, match: /^[A-Z]{2,5}$/ },
    description: { type: String, trim: true, maxlength: 300, default: '' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // Used to give every issue a readable number: KEY-1, KEY-2 ...
    issueCounter: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// A user cannot reuse the same project key twice
projectSchema.index({ owner: 1, key: 1 }, { unique: true });

module.exports = mongoose.model('Project', projectSchema);
