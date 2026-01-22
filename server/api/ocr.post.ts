import { GoogleGenAI } from "@google/genai";

export default defineEventHandler(async (event) => {
  console.log('OCR API route called');
  try {
    const body = await readBody(event);
    const { base64Image, fileType } = body;
    console.log('Received base64Image, length:', base64Image ? base64Image.length : 0);
    console.log('File type:', fileType);

    if (!base64Image) {
      throw createError({
        statusCode: 400,
        statusMessage: 'base64Image is required'
      });
    }

    const ai = new GoogleGenAI({
      apiKey: process.env.NUXT_PUBLIC_GEMINI_API_KEY || process.env.GOOGLE_API_KEY
    });

    const fileTypeText = fileType === 'pdf' ? 'PDF document' : 'image';
    const prompt = `
Perform OCR and extract product order information from the ${fileTypeText}. 

CRITICAL INSTRUCTIONS:
1. Clean the text and keep the original information 
2. Output: Return ONLY a valid JSON object as follow:
        {
            "title": "xxxx"   # Indicate this is document title, such as: Order, Quotation or other...
            "customer": {
                "name": "xxx",
                "phone": "xxxx",
                "addess": "xxxxx",
                "payment_method": "xxx"
            },
            "products": [
                {
                    "name": "xxxxx",
                    "quantity": xxxxx, 
                    "price": xxxxx
                }
            ]
        }
        `;

    // The new SDK handles the versioning for these models much better
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          parts: [
            { text: prompt },
            { 
              inlineData: {
                data: base64Image,
                mimeType: fileType === 'pdf' ? 'image/png' : 'image/png',
              }
            }
          ]
        }
      ],
    });

    // Extract text from response - response structure: candidates[0].content.parts[0].text
    let responseText = '';
    if (response.candidates && response.candidates.length > 0) {
      const candidate = response.candidates[0];
      if (candidate.content && candidate.content.parts && candidate.content.parts.length > 0) {
        responseText = candidate.content.parts.map((part: any) => part.text || '').join('');
      }
    }
    
    if (!responseText) {
      throw createError({
        statusCode: 500,
        statusMessage: 'No response text received from Gemini API'
      });
    }
    
    // Clean up the response to extract only the JSON part
    const jsonMatch = responseText.match(/```json\n([\s\S]*?)\n```/) || responseText.match(/```\n([\s\S]*?)\n```/);
    const jsonResponse = jsonMatch ? jsonMatch[1] : responseText.trim();
    
    return JSON.parse(jsonResponse);

  } catch (error: any) {
    console.error('Server API error:', error);
    throw createError({
      statusCode: error.statusCode || 500,
      statusMessage: error.statusMessage || error.message || 'Internal server error'
    });
  }
});

