export enum EmotionType {
  HAPPY = 'happy',
  SAD = 'sad',
  FEAR = 'fear',
  NEUTRAL = 'neutral',
  ANGRY = 'angry',
  SURPRISE = 'surprise',
  DISGUST = 'disgust',
  UNKNOWN = 'unknown'
}

export interface EmotionAnalysis {
  emotion: EmotionType;
  confidence: number;
  description?: string;
}

export interface HistoryItem extends EmotionAnalysis {
  timestamp: number;
}
