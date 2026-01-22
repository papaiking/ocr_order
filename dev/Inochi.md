This is an requirement from customer to make AI app to assist them in managing retail system:
    ```
    💥Meet Inochi

    What if your AI could eliminate the manual data entry bottleneck for one of Vietnam's fastest-growing consumer brands?

    Inochi (a member of DNP Corp)’s sale admins are manually entering orders from PDF files and images into the SO/Bravo system, leading to time loss and high risk of input errors.

    They’re inviting AI, OCR, and Retail-Tech startups to co-create breakthrough solutions to:

    Automate Order Processing: Implement an AI/OCR solution for seamless, direct data extraction from orders (PDFs/images) into the SO/Bravo system.

    Accelerate Business Operations: Eliminate the manual entry bottleneck to drastically reduce order processing time and streamline the retail supply chain.
    Ensure Data Accuracy: Mitigate input errors, ensure data consistency, and enable real-time synchronization across retail and e-commerce platforms.
    ```
Based on documents provided with an image demo on order recognition, make an proposal to customer.


# Import button
In the page, the "Recognized Content" part, after clicking to "Impoort" button, let send the JSON value to following URL:

URL: https://wf.gnixy.com/webhook/3d4ac05a-05b7-44c7-9253-14301f1956f7
Method: POST
Data format: JSON
header Authentication token: BEARER eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IlRodWMgVnUiLCJhZG1pbiI6dHJ1ZSwiaWF0IjoxNTE2MjM5MDIyfQ.CoUOrOtmunXGMG8u59CK6pIN1UurOrVsapGhaPaJrJ4

# Task: use gemini model
- Make an .env file, and declare configuration for Gemini model
- Update server service file: counting and ocr.post to use Gemini service in stead of using local LLM model
- Let use Gemini API at this endpoint: https://aistudio.google.com/u/3/apikey
- Try use import { GoogleGenAI } from "@google/genai"; in stead of "@google/generative-ai";

This is sample code to use GoogleGenAI library. Update code to use this one
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.NUXT_PUBLIC_GEMINI_API_KEY
});

// The new SDK handles the versioning for these models much better
const response = await ai.models.generateContent({
  model: "gemini-3-flash-preview",
  contents: [
    {
      parts: [
        { text: "What is in this image?" },
        { 
          inline_data: { 
            mime_type: "image/png", 
            data: "BASE64_ENCODED_IMAGE" 
          } 
        }
      ]
    }
  ],
});