import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function generateStoryImage(
  description: string, 
  previousImageData?: string,
  artStyle: 'claymation' | 'flat_vector' | 'watercolor' | 'crayon' = 'claymation'
): Promise<string | null> {
  // Define style anchors based on user selection
  let styleAnchor = "";
  
  if (artStyle === 'flat_vector') {
    styleAnchor = "in a clean flat 2D vector graphic illustration style, solid bold colorful shapes, cute minimalist vector character design, child-friendly, modern playful artwork. Crucially, characters MUST naturally feature a prominent 'Big Heart' brand symbol (such as a cute red heart badge, red heart patterns, or a heart logo) gracefully integrated into their clothing, hats, or accessories";
  } else if (artStyle === 'watercolor') {
    styleAnchor = "in a dreamy watercolor fairy tale illustration style, soft textured watercolor washes, delicate hand-drawn ink outlines, soft pastel color scheme, warm, cozy, whimsical storybook style";
  } else if (artStyle === 'crayon') {
    styleAnchor = "in a cute child-like pastel crayon drawing style, visible crayon texture strokes, rich waxy color pencil sketch, hand-drawn warm illustration style, soft textured lines, playful and joyful";
  } else {
    // Default: claymation
    styleAnchor = "in a consistent 3D papercraft and claymation animation style, handcrafted feel, soft volumetric lighting, vibrant saturated colors, child-friendly, whimsical, high quality 4k, miniature set photography style";
  }

  const enhancedPrompt = `${description}. MAINTAIN IDENTICAL CHARACTER DESIGN FROM THE REFERENCE IMAGE. Style: ${styleAnchor}`;
  
  try {
    const parts: any[] = [{ text: enhancedPrompt }];

    // If we have a previous image, add it as a reference bit
    if (previousImageData) {
      const base64Data = previousImageData.split(',')[1] || previousImageData;
      parts.unshift({
        inlineData: {
          data: base64Data,
          mimeType: "image/png"
        }
      });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: parts,
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1",
        },
      },
    });

    if (response.candidates && response.candidates[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          const base64EncodeString: string = part.inlineData.data;
          return `data:image/png;base64,${base64EncodeString}`;
        }
      }
    }
  } catch (error: any) {
    console.error("Image generation failed:", error);
    // Specifically handle quota exceeded (429)
    if (error?.message?.includes("429") || error?.status === "RESOURCE_EXHAUSTED" || error?.message?.includes("RESOURCE_EXHAUSTED")) {
      console.warn("Quota exceeded for image generation. Returning fallback.");
      return null;
    }
    // For other errors, we might still want to return null to avoid breaking the flow
    return null;
  }

  return null;
}
