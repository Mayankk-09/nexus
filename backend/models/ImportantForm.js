const mongoose = require('mongoose');

const importantFormSchema = new mongoose.Schema({
  title: { type: String, required: true },
  link: { type: String, required: true },
  dueDate: { type: Date, required: true },
  completedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
}, {
  timestamps: true
});

module.exports = mongoose.model('ImportantForm', importantFormSchema);
