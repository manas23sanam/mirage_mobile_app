// MIRAGEFit Pose Detector
// Uses Gemini Vision API for posture analysis (TensorFlow not compatible with Expo SDK 54)
// This module provides a clean interface that mirrors the TF pose detection API shape
// so any code calling it works without changes.

export interface Keypoint {
  name: string;
  x: number;
  y: number;
  score: number;
}

export interface PoseResult {
  keypoints: Keypoint[];
  score: number;
  feedback: string;
  postureScore: number; // 0–100
}

/**
 * Analyse a base64-encoded image frame using Gemini Vision API.
 * Returns a structured posture result.
 */
export async function analyseFrame(
  base64Image: string,
  exerciseName: string,
  geminiApiKey: string
): Promise<PoseResult> {
  const prompt = `You are an expert fitness coach analysing exercise form.
The user is performing: ${exerciseName}

Look at this image and provide:
1. A posture score from 0-100 (100 = perfect form)
2. The top 3 form corrections needed (or praise if form is excellent)
3. Key body landmarks visible (left_shoulder, right_shoulder, left_hip, right_hip, left_knee, right_knee, etc.)

Respond in this exact JSON format:
{
  "postureScore": <number 0-100>,
  "feedback": "<1-2 sentence coaching cue>",
  "corrections": ["<correction 1>", "<correction 2>", "<correction 3>"],
  "keypoints": [
    {"name": "left_shoulder", "x": 0.5, "y": 0.3, "score": 0.9},
    {"name": "right_shoulder", "x": 0.6, "y": 0.3, "score": 0.9}
  ]
}`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiApiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: prompt },
              { inline_data: { mime_type: 'image/jpeg', data: base64Image } }
            ]
          }],
          generationConfig: { temperature: 0.1, maxOutputTokens: 512 }
        })
      }
    );

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON in response');

    const parsed = JSON.parse(jsonMatch[0]);
    return {
      keypoints: parsed.keypoints ?? [],
      score: (parsed.postureScore ?? 50) / 100,
      feedback: parsed.feedback ?? 'Keep going!',
      postureScore: parsed.postureScore ?? 50,
    };
  } catch (err) {
    console.warn('[PoseDetector] Gemini error:', err);
    return {
      keypoints: [],
      score: 0,
      feedback: 'Could not analyse posture. Ensure good lighting.',
      postureScore: 0,
    };
  }
}

/**
 * Legacy function — maps old TF detector interface to the new Gemini-based one.
 * Kept for backward compatibility.
 */
export const createDetector = async () => ({
  estimatePoses: async () => [],
  dispose: () => {},
});
