import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

export const analyzeTrackInfo = async (trackName: string): Promise<string> => {
  if (!apiKey) {
    return "کلید API یافت نشد. لطفاً تنظیمات را بررسی کنید.";
  }

  try {
    const model = 'gemini-2.5-flash';
    const prompt = `
      به عنوان یک متخصص موسیقی، اطلاعات مختصری درباره آهنگ، هنرمند یا ژانر احتمالی برای فایلی با نام زیر به زبان فارسی ارائه بده. 
      اگر نام فایل مشخص نیست، فقط یک جمله عمومی انگیزشی درباره موسیقی بگو.
      لحن پاسخ باید دوستانه و کوتاه (حداکثر ۳ جمله) باشد.
      
      نام فایل/آهنگ: "${trackName}"
    `;

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingBudget: 0 } 
      }
    });

    return response.text || "اطلاعاتی یافت نشد.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "خطا در دریافت اطلاعات هوش مصنوعی.";
  }
};