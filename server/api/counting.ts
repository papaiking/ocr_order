import { GoogleGenAI } from "@google/genai";

export default defineEventHandler(async (event) => {
  console.log('Counting things API route called');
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
Role: You are a Professional Inventory Audit Specialist expert in retail warehouse management. Your task is to perform a visual stock-take of plastic household products from the provided image.

Task Objectives:
1. Identify: Detect every distinct plastic household product visible in the image.
2. Classify: Describe each item in Vietnamese. You must distinguish items by Product Name, Color, and Size (if size is visually estimable or labeled).
3. Count: Provide an accurate tally for each unique variation.

Strict Counting Rules:
1. Unique SKU Logic: If two items are the same type but differ in color or size, they must be listed as separate entries.
2. Visibility Filter: Only count objects that are clearly visible and can be identified with high confidence. Do not guess for blurred or heavily obscured items.
3. Vietnamese Naming: Use standard commercial Vietnamese terms (e.g., "Rổ nhựa", "Chậu thau", "Hộp thực phẩm").
4. If there is a red boundary in the image, locate the red boundary within the image and you must ONLY count and analyze objects located entirely or mostly inside this red boundary. If there is not any boundary, counting in entire image.

Output Format: Return ONLY a valid JSON object. Do not include any conversational text, markdown headers, or explanations. Use the following structure:
JSON
{
  "products": [
    {
      "name": "[Name] - [Color] - [Size/Description]",
      "quantity": 0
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

