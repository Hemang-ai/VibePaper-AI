import { GoogleGenAI, Modality } from "@google/genai";
import { AspectRatio } from '../types';

// FIX: Initialize GoogleGenAI strictly with process.env.API_KEY as per guidelines.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateWallpapers = async (
  prompt: string, 
  aspectRatio: AspectRatio, 
  numberOfImages: number = 4,
  baseImage?: { data: string; mimeType: string }
): Promise<string[]> => {
  try {
    // Image-to-Image generation using gemini-2.5-flash-image
    if (baseImage) {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              inlineData: {
                data: baseImage.data,
                mimeType: baseImage.mimeType,
              },
            },
            {
              text: prompt,
            },
          ],
        },
        config: {
          responseModalities: [Modality.IMAGE],
        },
      });

      const generatedImages: string[] = [];
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          const base64ImageBytes = part.inlineData.data;
          const imageUrl = `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
          generatedImages.push(imageUrl);
        }
      }
      if (generatedImages.length > 0) {
        return generatedImages;
      }
      throw new Error("The model did not return any images.");

    // Text-to-Image generation using imagen-4.0-generate-001
    } else {
      const response = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: `${prompt}, mobile wallpaper, high resolution, stunning, vibrant colors`,
        config: {
          numberOfImages,
          outputMimeType: 'image/jpeg',
          aspectRatio,
        },
      });

      if (response.generatedImages && response.generatedImages.length > 0) {
        return response.generatedImages.map(img => `data:image/jpeg;base64,${img.image.imageBytes}`);
      }
    }
    return [];
  } catch (error) {
    console.error("Error generating images:", error);
    throw new Error("Failed to generate images. Please check your prompt or API key.");
  }
};
