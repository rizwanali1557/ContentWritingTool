import mongoose from "mongoose";

const MessageSchema = new mongoose.Schema(
  { role: { type: String, enum: ["user", "assistant"], required: true }, content: String },
  { _id: false }
);

const KeywordSchema = new mongoose.Schema(
  {
    keyword: String,
    volume: Number,
    difficulty: Number,
    cpc: Number,
    competition: Number,
  },
  { _id: false }
);

const AdvancedArticleSessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  topic: { type: String, required: true },
  tone: { type: String, default: "Professional" },
  language: { type: String, default: "English" },
  wordCount: { type: Number, default: 1500 },
  status: {
    type: String,
    enum: ["in_progress", "pipeline", "completed", "failed"],
    default: "in_progress",
  },
  currentStep: { type: Number, default: 1 },
  messages: [MessageSchema],
  stepOutputs: { type: mongoose.Schema.Types.Mixed, default: {} },
  contentId: { type: mongoose.Schema.Types.ObjectId, ref: "Content" },
  tokensUsed: { type: Number, default: 0 },
  keywordSource: {
    type: String,
    enum: ["ai", "research"],
    default: "ai",
  },
  researchSummary: { type: mongoose.Schema.Types.Mixed },
  pipelineError: String,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

export default mongoose.models.AdvancedArticleSession ||
  mongoose.model("AdvancedArticleSession", AdvancedArticleSessionSchema);

export { KeywordSchema };
