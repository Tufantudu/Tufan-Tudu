import { GoogleGenAI } from "@google/genai";

export interface VideoGenerationParams {
  prompt?: string;
  image?: {
    data: string;
    mimeType: string;
  };
  config: {
    resolution: "720p" | "1080p";
    aspectRatio: "16:9" | "9:16";
  };
}

export const generateVideo = async (params: VideoGenerationParams) => {
  // Use the specific API_KEY for Veo (paid model)
  // We use the literal process.env.API_KEY to ensure Vite's define replacement works
  const apiKey = process.env.API_KEY || (globalThis as any).API_KEY;
  
  if (!apiKey || apiKey === 'MY_API_KEY' || apiKey === '') {
    throw new Error('API_KEY_MISSING: Please select a valid API key using the "Select API Key" button.');
  }

  const ai = new GoogleGenAI({ apiKey });
  
  const videoParams: any = {
    model: 'veo-3.1-fast-generate-preview',
    config: {
      numberOfVideos: 1,
      resolution: params.config.resolution,
      aspectRatio: params.config.aspectRatio,
    }
  };

  if (params.prompt) {
    videoParams.prompt = params.prompt;
  }

  if (params.image) {
    videoParams.image = {
      imageBytes: params.image.data,
      mimeType: params.image.mimeType,
    };
  }

  let operation = await ai.models.generateVideos(videoParams);

  return operation;
};

export const pollOperation = async (operation: any) => {
  const apiKey = process.env.API_KEY || (globalThis as any).API_KEY;
  const ai = new GoogleGenAI({ apiKey });
  return await ai.operations.getVideosOperation({ operation });
};

export const fetchVideoBlob = async (downloadLink: string) => {
  const apiKey = process.env.API_KEY || (globalThis as any).API_KEY;
  const response = await fetch(downloadLink, {
    method: 'GET',
    headers: {
      'x-goog-api-key': apiKey,
    },
  });
  
  if (!response.ok) {
    throw new Error(`Failed to fetch video: ${response.statusText}`);
  }
  
  return await response.blob();
};
