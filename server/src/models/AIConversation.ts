import mongoose, { Document, Schema } from 'mongoose';

export interface IListingDraft {
  crop?: string;
  quantity?: number;
  unit?: 'kg' | 'quintal' | 'ton';
  qualityGrade?: 'A' | 'B' | 'C';
  harvestDate?: string;
  expectedPrice?: number;
  minimumPrice?: number;
  location?: string;
  awaitingConfirm?: boolean;
}

export interface IAISessionState {
  lastCrop?: string;
  lastQuantity?: number;
  lastUnit?: string;
  lastState?: string;
  listingDraft?: IListingDraft | null;
}

export interface IAIConversation extends Document {
  userId: mongoose.Types.ObjectId;
  messages: Array<{
    role: 'user' | 'assistant';
    content: string;
    agentUsed?: string;
    cards?: Record<string, unknown>;
    timestamp: Date;
  }>;
  context?: string;
  language: string;
  sessionState?: IAISessionState;
  createdAt: Date;
  updatedAt: Date;
}

const aiConversationSchema = new Schema<IAIConversation>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    messages: [
      {
        role: { type: String, enum: ['user', 'assistant'], required: true },
        content: { type: String, required: true },
        agentUsed: { type: String },
        cards: { type: Schema.Types.Mixed },
        timestamp: { type: Date, default: Date.now },
      },
    ],
    context: { type: String },
    language: { type: String, default: 'en' },
    sessionState: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

aiConversationSchema.index({ userId: 1, updatedAt: -1 });

export const AIConversation = mongoose.model<IAIConversation>('AIConversation', aiConversationSchema);
