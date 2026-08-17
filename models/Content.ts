import mongoose from "mongoose";

const FaqSchema = new mongoose.Schema(
  { question: String, answer: String },
  { _id: false }
);

const InternalLinkSchema = new mongoose.Schema(
  { anchorText: String, suggestedTopic: String },
  { _id: false }
);

const ImageAltSchema = new mongoose.Schema(
  { placement: String, altText: String },
  { _id: false }
);

const SeoPackageSchema = new mongoose.Schema(
  {
    seoTitle: String,
    metaDescription: String,
    urlSlug: String,
    article: String,
    primaryKeyword: String,
    keywordDensity: Number,
    keywordDensityFlag: {
      type: String,
      enum: ["low", "good", "high"],
    },
    faq: [FaqSchema],
    internalLinkSuggestions: [InternalLinkSchema],
    imageAltTextSuggestions: [ImageAltSchema],
    articleSchemaJsonLd: String,
    faqSchemaJsonLd: String,
    nicheSchemaJsonLd: String,
  },
  { _id: false }
);

const ContentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  title: String,
  originalContent: String,
  humanizedContent: String,
  optimizedContent: String,
  seoPackage: SeoPackageSchema,
  keywords: [String],
  wordCount: Number,
  contentType: {
    type: String,
    default: "medium",
  },
  aiScore: Number,
  humanScore: Number,
  status: {
    type: String,
    enum: ["draft", "humanized", "optimized", "seo_ready"],
    default: "draft",
  },
  model: String,
  tokensUsed: { type: Number, default: 0 },
  optimizeTokensUsed: { type: Number, default: 0 },
  seoTokensUsed: { type: Number, default: 0 },
  humanizeSource: String,
  humanizeWarning: String,
  source: {
    type: String,
    enum: ["content_generator", "advanced_article", "pro_advanced_article"],
    default: "content_generator",
  },
  advancedSessionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "AdvancedArticleSession",
  },
  researchSummary: { type: mongoose.Schema.Types.Mixed },
  citationCheck: { type: mongoose.Schema.Types.Mixed },
  nicheClassification: { type: mongoose.Schema.Types.Mixed },
  disclaimer: String,
  authorCredential: { type: mongoose.Schema.Types.Mixed },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

export default mongoose.models.Content ||
  mongoose.model("Content", ContentSchema);
