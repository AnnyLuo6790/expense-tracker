import { GoogleGenAI } from "@google/genai";
import { Transaction } from "../types";

const genAI = new GoogleGenAI(process.env.GEMINI_API_KEY || "");

export async function analyzeReceipt(base64Image: string): Promise<Partial<Transaction> | null> {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    
    // Clean up the base64 string
    const base64Data = base64Image.split(',')[1] || base64Image;

    const prompt = `
      You are a specialized expense extraction AI. Analyze this payment certificate screenshot.
      Extract:
      1. amount: the decimal amount paid.
      2. merchant: the name of the store or person paid.
      3. date: in YYYY-MM-DD format (if visible, otherwise today's date).
      4. category: suggest one from: [餐饮, 购物, 出行, 居住, 娱乐, 医疗, 工作, 其他]. 
         Match: "瑞幸/肯德基" -> 餐饮, "滴滴/地铁/加油" -> 出行, etc.
      
      Return ONLY a JSON object like: {"amount": 12.50, "merchant": "Starbucks", "date": "2024-03-20", "category": "餐饮", "type": "expense"}
    `;

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: base64Data,
          mimeType: "image/jpeg"
        }
      }
    ]);

    const response = await result.response;
    const text = response.text();
    // Extract JSON from response
    const jsonMatch = text.match(/\{.*\}/s);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return null;
  } catch (error) {
    console.error("OCR analysis failed:", error);
    return null;
  }
}

export async function getOptimizationTips(transactions: Transaction[]): Promise<string> {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    
    const summary = transactions.map(t => `${t.transaction_date}: ${t.merchant || t.category} - ${t.amount}`).join("\n");

    const prompt = `
      Analyze the following monthly expense records and provide 3 brief, actionable savings tips in Chinese.
      Focus on identifying patterns like frequent small purchases or high categories.
      Be encouraging but direct.
      
      Records:
      ${summary}
    `;

    const result = await model.generateContent(prompt);
    return result.response.text();
  } catch (error) {
    return "分析失败，请稍后再试。";
  }
}
