import mongoose from "mongoose";

const ApiUsageSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  action: {
    type: String,
    enum: [
      "generate",
      "humanize",
      "keywords",
      "optimize",
      "advanced_generate",
      "citation_verify",
    ],
    required: true,
  },
  tokensUsed: { type: Number, default: 0 },
  model: String,
  provider: {
    type: String,
    enum: ["claude", "writehuman"],
    required: true,
  },
  createdAt: { type: Date, default: Date.now, index: true },
});

export default mongoose.models.ApiUsage ||
  mongoose.model("ApiUsage", ApiUsageSchema);
