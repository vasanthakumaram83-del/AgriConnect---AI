import { env } from '../config/env';
import { AIConversation, IAISessionState, IListingDraft } from '../models/AIConversation';
import * as aiTools from './aiTools';
import { detectLanguage, getLanguageName, resolveResponseLanguage } from './languageDetector';
import { ChatbotRole, isAdminRestrictedQuery, matchRoleFaq } from './agribotFaq';
import { CROP_CATEGORIES, SUPPORTED_22_LANGUAGES } from '../utils/constants';

export interface AgentResult {
  reply: string;
  agentUsed: string;
  dataSource: 'live_db_and_sample_market' | 'llm_grounded';
  detectedLanguage: string;
  detectedLanguageCode: string;
  isMixed: boolean;
  responseLanguage: string;
  responseLanguageName: string;
  prioritySource: string;
  cards?: {
    marketPrices?: Array<Record<string, unknown>>;
    bidComparison?: Record<string, unknown>;
    marketRecommendations?: Array<Record<string, unknown>>;
    listingPreview?: IListingDraft;
    createdListing?: Record<string, unknown>;
    rewardSummary?: Record<string, unknown>;
    equipmentOffers?: Array<Record<string, unknown>>;
    trendSummary?: Record<string, unknown>;
  };
}

const MULTILINGUAL_CROP_ALIASES: Array<{ crop: string; pattern: RegExp }> = [
  { crop: 'Tomato', pattern: /tomato|ಟೊಮೇಟೊ|ಟೊಮೆಟೊ|टमाटर|தக்காளி|టమాటా|టమోటా|টমেটো|टोमॅटो|ટામેટા|ਟਮਾਟਰ|ٹماٹر|ତମାଟୋ|തക്കാളി/i },
  { crop: 'Rice', pattern: /rice|paddy|ಅಕ್ಕಿ|ಭತ್ತ|चावल|धान|அரிசி|நெல்|బియ్యం|వరి|চাল|ধান|तांदूळ|ભાત|ਚੌਲ|چاول|ଚାଉଳ|അരി/i },
  { crop: 'Onion', pattern: /onion|ಈರುಳ್ಳಿ|प्याज|வெங்காயம்|ఉల్లిపాయ|পেঁয়াজ|कांदा|ડુંગળી|ਪਿਆਜ਼|پیاز|ପିଆଜ|സവാള/i },
  { crop: 'Potato', pattern: /potato|ಆಲೂಗಡ್ಡೆ|आलू|உருளைக்கிழங்கு|బంగాళాదుంప|আলু|बटाटा|બટાકા|ਆਲੂ|آلو|ଆଳୁ|ഉരുളക്കിഴങ്ങ്/i },
  { crop: 'Wheat', pattern: /wheat|ಗೋಧಿ|गेहूं|गहू|கோதுமை|గోధుమ|গম|ઘઉં|ਕਣਕ|گندم|ଗହମ|ഗോതമ്പ്/i },
  { crop: 'Cotton', pattern: /cotton|ಹತ್ತಿ|कपास|பருத்தி|పత్తి|তুলা|कापूस|કપાસ|ਕਪਾਹ|کپاس/i },
  { crop: 'Maize', pattern: /maize|corn|ಮೆಕ್ಕೆಜೋಳ|मक्का|மக்காச்சோளம்|మొక్కజొన్న|ভুট্টা|मका/i },
  { crop: 'Sugarcane', pattern: /sugarcane|ಕಬ್ಬು|गन्ना|கரும்பு|చెరకు|আখ|ऊस/i },
  { crop: 'Coconut', pattern: /coconut|ತೆಂಗಿನಕಾಯಿ|नारियल|தேங்காய்|కొబ్బరి|নারকেল/i },
  { crop: 'Arecanut', pattern: /arecanut|ಅಡಿಕೆ|सुपारी/i },
  { crop: 'Pepper', pattern: /pepper|ಮೆಣಸು|काली मिर्च/i },
  { crop: 'Coffee', pattern: /coffee|ಕಾಫಿ|कॉफी/i },
];

const STATE_NAMES = [
  'Karnataka',
  'Maharashtra',
  'Gujarat',
  'Tamil Nadu',
  'Andhra Pradesh',
  'Telangana',
  'Kerala',
  'Madhya Pradesh',
  'Punjab',
  'Haryana',
  'Uttar Pradesh',
  'Rajasthan',
  'West Bengal',
  'Odisha',
];

const translationCache = new Map<string, string>();

function extractCrop(message: string, fallbackCrop?: string): { crop: string; explicitlyMentioned: boolean } {
  for (const entry of MULTILINGUAL_CROP_ALIASES) {
    if (entry.pattern.test(message)) return { crop: entry.crop, explicitlyMentioned: true };
  }
  const direct = CROP_CATEGORIES.find((c) => message.toLowerCase().includes(c.toLowerCase()));
  if (direct) return { crop: direct, explicitlyMentioned: true };
  return { crop: fallbackCrop || 'Tomato', explicitlyMentioned: false };
}

function extractQuantity(message: string): { quantity?: number; unit?: 'kg' | 'quintal' | 'ton' } {
  const match = message.match(
    /(\d+(?:\.\d+)?)\s*(kg|kilo|quintal|quintals|ton|tons|ಕೆಜಿ|ಕ್ವಿಂಟಾಲ್|किलो|क्विंटल|கிலோ|குவிண்டால்|కిలో|క్వింటాల్)/i
  );
  if (!match) return {};
  const quantity = Math.round(Number(match[1]));
  const rawUnit = match[2].toLowerCase();
  let unit: 'kg' | 'quintal' | 'ton' = 'kg';
  if (
    rawUnit.includes('quintal') ||
    rawUnit.includes('ಕ್ವಿಂಟಾಲ್') ||
    rawUnit.includes('क्विंटल') ||
    rawUnit.includes('குவிண்டால்') ||
    rawUnit.includes('క్వింటాల్')
  ) {
    unit = 'quintal';
  } else if (rawUnit.includes('ton')) {
    unit = 'ton';
  }
  return { quantity, unit };
}

function extractState(message: string, fallbackState?: string): string | undefined {
  const found = STATE_NAMES.find((s) => message.toLowerCase().includes(s.toLowerCase()));
  return found || fallbackState;
}

function detectIntent(message: string, sessionState: IAISessionState): string {
  const lower = message.toLowerCase();
  if (sessionState.listingDraft) {
    if (/^(cancel|stop|abort|nevermind|ರದ್ದು|रद्द)/i.test(lower)) return 'listing_cancel';
    return 'guided_listing';
  }
  if (/(want to sell|list my crop|create listing|sell my|post crop|ಮಾರಾಟ ಮಾಡ|फसल बेच|பயிர் விற்க|పంట అమ్మ|ফসল বিক্রি)/i.test(lower)) {
    return 'guided_listing';
  }
  if (/fertilizer|npk|urea|manure|compost|ಗೊಬ್ಬರ|खाद|उर्वरक|உரம்|ఎరువులు|ಎరువు|সার|खत|ખાતર|ਖਾਦ|کھاد|വളം|ସାର/i.test(lower)) {
    return 'fertilizer_advice';
  }
  if (/disease|pest|blight|insect|fungus|leaf spot|ರೋಗ|ಕೀಟ|कीट|रोग|நோய்|பூச்சி|తెగులు|পোকা/i.test(lower)) {
    return 'crop_disease';
  }
  if (/scheme|subsidy|pm-kisan|pm kisan|insurance|fasal bima|loan|ಯೋಜನೆ|ಸಬ್ಸಿಡಿ|योजना|सब्सिडी|திட்டம்|పథకం/i.test(lower)) {
    return 'govt_schemes';
  }
  if (/weather|rain|irrigation|water|ಹವಾಮಾನ|ಮಳೆ|ನೀರಾವರಿ|मौसम|बारिश|सिंचाई|வானிலை|వాతావరణం/i.test(lower)) {
    return 'weather_and_irrigation';
  }
  if (/which market|suitable market|where should i sell|best market|recommend.*market|ಹೆಚ್ಚು ಲಾಭ|ಯಾವ ಮಾರುಕಟ್ಟೆ|किस मंडी|कौन सा बाजार|எந்த சந்தை|ఏ మార్కెట్|কোন বাজার/i.test(lower)) {
    return 'market_recommendation';
  }
  if (/best bid|which.*bid|compare.*bid|active bid|my bid|ಹರಾಜು|ಬಿಡ್|बोली|ஏலம்|బిడ్|দর/i.test(lower)) {
    return 'bid_recommendation';
  }
  if (/forecast|predict|trend|demand|increasing|decreasing|future|ಮುನ್ಸೂಚನೆ|ಬೇಡಿಕೆ|बढ़ती मांग|पूर्वानुमान/i.test(lower)) {
    return 'demand_forecasting';
  }
  if (/price|market|rate|mandi|ಬೆಲೆ|ಮಾರುಕಟ್ಟೆ|दाम|भाव|मंडी|விலை|சந்தை|ధర|మార్కెట్|দাম|বাজার|दर|किंमत/i.test(lower)) {
    return 'market_intelligence';
  }
  if (/reward|point|redeem|equipment|tool|discount|offer|ಬಹುಮಾನ|ಉಪಕರಣ|इनाम|अंक|उपकरण/i.test(lower)) {
    return 'rewards_and_equipment';
  }
  if (/how do i|how to|where can i|register|transaction|payment|wallet|receipt|help|ಸಹಾಯ|ಹೇಗೆ|कैसे|मदद/i.test(lower)) {
    return 'platform_help';
  }
  return 'farmer_assistant';
}

async function callGemini(systemPrompt: string, historyText: string, userMessage: string): Promise<string | null> {
  if (!env.geminiApiKey) return null;
  const models = ['gemini-3-flash-preview', 'gemini-3.8-flash'];
  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.geminiApiKey}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `${systemPrompt}\n\nRecent Conversation:\n${historyText}\n\nCurrent User Message: ${userMessage}`,
                },
              ],
            },
          ],
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) continue;
      const data = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || null;
      if (text) return text;
    } catch {
      // Try next fallback model
    }
  }
  return null;
}

async function translateViaFreeGtx(text: string, targetLang: string): Promise<string | null> {
  if (targetLang === 'en' || env.nodeEnv === 'test') return null;
  const cacheKey = `${targetLang}:${text}`;
  const cached = translationCache.get(cacheKey);
  if (cached) return cached;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(
      targetLang
    )}&dt=t&q=${encodeURIComponent(text)}`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const data = (await res.json()) as unknown[];
    const segments = Array.isArray(data?.[0]) ? (data[0] as Array<[string]>) : null;
    if (!segments) return null;
    const translated = segments.map((s) => s[0] || '').join('').trim();
    if (!translated) return null;
    if (translationCache.size > 400) translationCache.clear();
    translationCache.set(cacheKey, translated);
    return translated;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function buildOfflineRegionalFallback(
  langCode: string,
  intent: string,
  ctx: {
    crop: string;
    marketName?: string;
    marketState?: string;
    modalPrice?: number;
    unit?: string;
    fertilizerNpk?: string;
    fertilizerOrganic?: string;
    points?: number;
  }
): string | null {
  const templates: Record<string, Record<string, string>> = {
    kn: {
      market_intelligence: ctx.modalPrice
        ? `${ctx.crop} ಮಾರುಕಟ್ಟೆ ಬೆಲೆ: ${ctx.marketName} (${ctx.marketState}) ನಲ್ಲಿ ಮಾದರಿ ದರ ₹${ctx.modalPrice}/${ctx.unit || 'kg'} (ಮಾದರಿ ಡೇಟಾ). ಉತ್ತಮ ಬೆಲೆಗಾಗಿ ಮಾರುಕಟ್ಟೆ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ನಲ್ಲಿ ಇತರ ಮಂಡಿಗಳೊಂದಿಗೆ ಹೋಲಿಸಿ.`
        : `${ctx.crop} ಬೆಳೆಗೆ ಪ್ರಸ್ತುತ ಮಾರುಕಟ್ಟೆ ದಾಖಲೆಗಳು ಲಭ್ಯವಿಲ್ಲ. ಮಾರುಕಟ್ಟೆ ಇಂಟೆಲಿಜೆನ್ಸ್ ಪುಟವನ್ನು ಪರಿಶೀಲಿಸಿ.`,
      market_recommendation: ctx.modalPrice
        ? `${ctx.crop} ಮಾರಾಟಕ್ಕೆ ${ctx.marketName} (${ctx.marketState}) ಉತ್ತಮ ಆಯ್ಕೆಯಾಗಿದೆ — ದರ ₹${ctx.modalPrice}/${ctx.unit || 'kg'}. ಸಾಗಾಣಿಕೆ ವೆಚ್ಚವನ್ನು ಗಮನಿಸಿ ನಿರ್ಧರಿಸಿ.`
        : `${ctx.crop} ಬೆಳೆಗೆ ಮಾರುಕಟ್ಟೆ ಶಿಫಾರಸು ಡೇಟಾ ಸದ್ಯ ಲಭ್ಯವಿಲ್ಲ.`,
      fertilizer_advice: `${ctx.crop} ಬೆಳೆಗೆ ಗೊಬ್ಬರ ಶಿಫಾರಸು:\n• NPK: ${ctx.fertilizerNpk}\n• ಸಾವಯವ ಗೊಬ್ಬರ: ${ctx.fertilizerOrganic}\n• ನಿಖರ ಪ್ರಮಾಣಕ್ಕಾಗಿ ಹತ್ತಿರದ ಕೃಷಿ ವಿಜ್ಞಾನ ಕೇಂದ್ರದಲ್ಲಿ (KVK) ಮಣ್ಣು ಪರೀಕ್ಷೆ ಮಾಡಿಸಿ.`,
      crop_disease: `${ctx.crop} ಬೆಳೆ ರೋಗ/ಕೀಟ ನಿಯಂತ್ರಣ: ಬಾಧಿತ ಎಲೆಗಳನ್ನು ತೆಗೆದುಹಾಕಿ, ಬೇವಿನ ಎಣ್ಣೆ (Neem oil) ಸಿಂಪಡಿಸಿ ಮತ್ತು ತೀವ್ರ ಸಮಸ್ಯೆಗೆ KVK ಕೃಷಿ ತಜ್ಞರನ್ನು ಸಂಪರ್ಕಿಸಿ.`,
      govt_schemes: `ರೈತರಿಗೆ ಪ್ರಮುಖ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು: PM-KISAN, ಪ್ರಧಾನಮಂತ್ರಿ ಫಸಲ್ ಬಿಮಾ ಯೋಜನೆ (PMFBY), ಮತ್ತು ಮಣ್ಣಿನ ಆರೋಗ್ಯ ಕಾರ್ಡ್. ಅಧಿಕೃತ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಅರ್ಹತೆಯನ್ನು ಪರಿಶೀಲಿಸಿ.`,
      rewards_and_equipment: `ನಿಮ್ಮಲ್ಲಿ ${ctx.points ?? 0} ಬಹುಮಾನ ಅಂಕಗಳು (Reward Points) ಲಭ್ಯವಿವೆ. ಉಪಕರಣ ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ (/equipment) ರಿಯಾಯಿತಿಗಾಗಿ ಇವುಗಳನ್ನು ಬಳಸಬಹುದು.`,
      farmer_assistant: `${ctx.crop} ಬೆಳೆ, ಮಾರುಕಟ್ಟೆ ದರ (${ctx.modalPrice ? `₹${ctx.modalPrice}/${ctx.unit}` : 'ಲಭ್ಯ'}), ಗೊಬ್ಬರ ಅಥವಾ ಬಿಡ್‌ಗಳ ಬಗ್ಗೆ ನಿಮ್ಮ ನಿರ್ದಿಷ್ಟ ಪ್ರಶ್ನೆಯನ್ನು ಕೇಳಿ.`,
    },
    hi: {
      market_intelligence: ctx.modalPrice
        ? `${ctx.crop} बाजार भाव: ${ctx.marketName} (${ctx.marketState}) में मॉडल कीमत ₹${ctx.modalPrice}/${ctx.unit || 'kg'} है (सैंपल डेटा)। बेहतर कीमत के लिए अन्य मंडियों से तुलना करें।`
        : `${ctx.crop} के लिए अभी ताजा बाजार डेटा उपलब्ध नहीं है।`,
      market_recommendation: ctx.modalPrice
        ? `${ctx.crop} बेचने के लिए ${ctx.marketName} (${ctx.marketState}) एक मजबूत विकल्प है — भाव ₹${ctx.modalPrice}/${ctx.unit || 'kg'}। परिवहन खर्च देखकर निर्णय लें।`
        : `${ctx.crop} के लिए मंडी सुझाव उपलब्ध नहीं है।`,
      fertilizer_advice: `${ctx.crop} फसल के लिए उर्वरक सलाह:\n• NPK: ${ctx.fertilizerNpk}\n• जैविक खाद: ${ctx.fertilizerOrganic}\n• सटीक मात्रा के लिए नजदीकी कृषि विज्ञान केंद्र (KVK) में मिट्टी की जांच कराएं।`,
      crop_disease: `${ctx.crop} रोग व कीट प्रबंधन: संक्रमित पत्तियों को हटाएं, नीम का तेल छिड़कें और गंभीर समस्या के लिए KVK विशेषज्ञ से सलाह लें।`,
      govt_schemes: `किसानों के लिए प्रमुख सरकारी योजनाएं: PM-KISAN, प्रधानमंत्री फसल बीमा योजना (PMFBY) और मृदा स्वास्थ्य कार्ड।`,
      rewards_and_equipment: `आपके पास ${ctx.points ?? 0} रिवॉर्ड पॉइंट्स उपलब्ध हैं, जिन्हें आप उपकरण दुकान (/equipment) में छूट के लिए उपयोग कर सकते हैं।`,
      farmer_assistant: `कृपया ${ctx.crop} की खेती, खाद, मंडी भाव या आपकी सक्रिय बोलियों के बारे में अपना प्रश्न पूछें।`,
    },
    ta: {
      market_intelligence: ctx.modalPrice
        ? `${ctx.crop} சந்தை விலை: ${ctx.marketName} (${ctx.marketState}) சந்தையில் ₹${ctx.modalPrice}/${ctx.unit || 'kg'} (மாதிரி தரவு).`
        : `${ctx.crop} பயிருக்கான சந்தை விலை தற்போது கிடைக்கவில்லை.`,
      fertilizer_advice: `${ctx.crop} பயிருக்கு உரப் பரிந்துரை:\n• NPK: ${ctx.fertilizerNpk}\n• இயற்கை உரம்: ${ctx.fertilizerOrganic}\n• அருகிலுள்ள KVK மையத்தில் மண் பரிசோதனை செய்யவும்.`,
      farmer_assistant: `${ctx.crop} பயிர் விலை, உரம் அல்லது ஏலம் குறித்து உங்கள் கேள்வியைக் கேளுங்கள்.`,
    },
    te: {
      market_intelligence: ctx.modalPrice
        ? `${ctx.crop} మార్కెట్ ధర: ${ctx.marketName} (${ctx.marketState}) లో ₹${ctx.modalPrice}/${ctx.unit || 'kg'} (నమూనా డేటా).`
        : `${ctx.crop} కోసం తాజా మార్కెట్ ధరలు అందుబాటులో లేవు.`,
      fertilizer_advice: `${ctx.crop} పంటకు ఎరువుల సలహా:\n• NPK: ${ctx.fertilizerNpk}\n• సేంద్రియ ఎరువు: ${ctx.fertilizerOrganic}\n• సమీపంలోని KVK లో మట్టి పరీక్ష చేయించండి.`,
      farmer_assistant: `${ctx.crop} పంట ధరలు, ఎరువులు లేదా బిడ్ల గురించి మీ ప్రశ్నను అడగండి.`,
    },
    ml: {
      fertilizer_advice: `${ctx.crop} വിളയ്ക്കുള്ള വളപ്രയോഗ നിർദ്ദേശം:\n• NPK: ${ctx.fertilizerNpk}\n• ജൈവവളം: ${ctx.fertilizerOrganic}`,
      market_intelligence: ctx.modalPrice
        ? `${ctx.crop} വിപണി വില (${ctx.marketName}): ₹${ctx.modalPrice}/${ctx.unit || 'kg'}.`
        : `${ctx.crop} വിപണി വില ഇപ്പോൾ ലഭ്യമല്ല.`,
    },
    mr: {
      fertilizer_advice: `${ctx.crop} पिकासाठी खत सल्ला:\n• NPK: ${ctx.fertilizerNpk}\n• सेंद्रिय खत: ${ctx.fertilizerOrganic}`,
      market_intelligence: ctx.modalPrice
        ? `${ctx.crop} बाजारभाव (${ctx.marketName}): ₹${ctx.modalPrice}/${ctx.unit || 'kg'}.`
        : `${ctx.crop} साठी बाजारभाव सध्या उपलब्ध नाहीत.`,
    },
    bn: {
      fertilizer_advice: `${ctx.crop} ফসলের সার পরামর্শ:\n• NPK: ${ctx.fertilizerNpk}\n• জৈব সার: ${ctx.fertilizerOrganic}`,
      market_intelligence: ctx.modalPrice
        ? `${ctx.crop} বাজার দর (${ctx.marketName}): ₹${ctx.modalPrice}/${ctx.unit || 'kg'}.`
        : `${ctx.crop} এর বাজার দর এখন পাওয়া যাচ্ছে না।`,
    },
    gu: {
      fertilizer_advice: `${ctx.crop} પાક માટે ખાતર સલાહ:\n• NPK: ${ctx.fertilizerNpk}\n• સેન્દ્રિય ખાતર: ${ctx.fertilizerOrganic}`,
      market_intelligence: ctx.modalPrice
        ? `${ctx.crop} બજાર ભાવ (${ctx.marketName}): ₹${ctx.modalPrice}/${ctx.unit || 'kg'}.`
        : `${ctx.crop} માટે બજાર ભાવ ઉપલબ્ધ નથી.`,
    },
    pa: {
      fertilizer_advice: `${ctx.crop} ਫ਼ਸਲ ਲਈ ਖਾਦ ਸਲਾਹ:\n• NPK: ${ctx.fertilizerNpk}\n• ਜੈਵਿਕ ਖਾਦ: ${ctx.fertilizerOrganic}`,
    },
    ur: {
      fertilizer_advice: `${ctx.crop} فصل کے لیے کھاد کا مشورہ:\n• NPK: ${ctx.fertilizerNpk}\n• نامیاتی کھاد: ${ctx.fertilizerOrganic}`,
    },
    or: {
      fertilizer_advice: `${ctx.crop} ଫସଲ ପାଇଁ ସାର ପରାମର୍ଶ:\n• NPK: ${ctx.fertilizerNpk}\n• ଜୈବିକ ସାର: ${ctx.fertilizerOrganic}`,
    },
  };

  const langTable = templates[langCode];
  if (!langTable) return null;
  return langTable[intent] || langTable.farmer_assistant || Object.values(langTable)[0] || null;
}

async function localizeReply(
  englishText: string,
  targetLangCode: string,
  intent: string,
  ctx: Parameters<typeof buildOfflineRegionalFallback>[2]
): Promise<string> {
  if (targetLangCode === 'en') return englishText;

  if (env.geminiApiKey) {
    const langMeta = SUPPORTED_22_LANGUAGES.find((l) => l.code === targetLangCode);
    const langName = langMeta ? `${langMeta.name} (${langMeta.nativeName})` : targetLangCode;
    const gemTranslated = await callGemini(
      `Translate the following agricultural assistant answer naturally into ${langName}. Preserve all numbers, ₹ currency values, crop names, units, and routes/URLs accurately. Respond ONLY with the translated text.`,
      '',
      englishText
    );
    if (gemTranslated) return gemTranslated;
  }

  const gtx = await translateViaFreeGtx(englishText, targetLangCode);
  if (gtx) return gtx;

  const offline = buildOfflineRegionalFallback(targetLangCode, intent, ctx);
  if (offline) return offline;

  return englishText;
}

export async function processAIChat(params: {
  userId: string;
  userRole: string;
  userProfileLanguage?: string;
  message: string;
  language?: string;
  context?: string;
  confirmListing?: boolean;
}): Promise<AgentResult> {
  const { userId, userRole, userProfileLanguage, message, language, confirmListing = false } = params;

  const existingConvo = await AIConversation.findOne({ userId }).lean();
  const sessionState: IAISessionState = { ...(existingConvo?.sessionState || {}) };
  const recentHistory = (existingConvo?.messages || [])
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Farmer' : 'AgriBot'}: ${m.content}`)
    .join('\n');

  // 1. Automatic Language Detection & 5-Level Priority Resolution
  const detected = detectLanguage(message);
  const resolved = resolveResponseLanguage({
    selectedLanguage: language,
    detected,
    conversationLanguage: existingConvo?.language,
    profileLanguage: userProfileLanguage,
  });

  const finalLangCode = resolved.responseLanguageCode;
  const finalLangName = resolved.responseLanguageName;

  // 2. Context Extraction (preserving previous crop/qty/state across follow-ups)
  const parsedQty = extractQuantity(message);
  const cropExtraction = extractCrop(message, sessionState.lastCrop);
  const detectedCrop = cropExtraction.crop;
  const detectedState = extractState(message, sessionState.lastState);

  if (parsedQty.quantity) sessionState.lastQuantity = parsedQty.quantity;
  if (parsedQty.unit) sessionState.lastUnit = parsedQty.unit;
  if (cropExtraction.explicitlyMentioned || !sessionState.lastCrop) {
    sessionState.lastCrop = detectedCrop;
  }
  if (detectedState) sessionState.lastState = detectedState;

  const agentUsedInitial = detectIntent(message, sessionState);
  let agentUsed = agentUsedInitial;
  let reply = '';
  let dataSource: AgentResult['dataSource'] = 'live_db_and_sample_market';
  const cards: AgentResult['cards'] = {};

  const normalizedRole: ChatbotRole =
    userRole === 'admin' ? 'admin' : userRole === 'buyer' ? 'buyer' : 'farmer';

  // 2a. Strict Server-Side Role Security Check: block Farmer/Buyer from Admin-only queries
  if (isAdminRestrictedQuery(message, normalizedRole)) {
    agentUsed = 'role_security_guard';
    if (finalLangCode === 'kn') {
      reply =
        'ಪ್ರವೇಶ ನಿರಾಕರಿಸಲಾಗಿದೆ: ನಿರ್ವಾಹಕ (Admin) ಮಾಹಿತಿ, ನೋಂದಾಯಿತ ಬಳಕೆದಾರರ ದಾಖಲೆಗಳು ಮತ್ತು Admin ಸೌಲಭ್ಯಗಳು ಅಧಿಕೃತ ನಿರ್ವಾಹಕರಿಗೆ ಮಾತ್ರ ಸೀಮಿತವಾಗಿವೆ.';
    } else if (finalLangCode === 'en') {
      reply =
        'Access Denied: Administrative data, registered user records, and Admin tools are restricted to authorized administrators only.';
    } else {
      reply = await localizeReply(
        'Access Denied: Administrative data, registered user records, and Admin tools are restricted to authorized administrators only.',
        finalLangCode,
        'role_security_guard',
        { crop: detectedCrop }
      );
    }
  } else {
    // 2b. Role-Based Verified Bilingual FAQ Match (45 FAQs across Farmer, Buyer, Admin)
    const matchedFaq = sessionState.listingDraft ? null : matchRoleFaq(message, normalizedRole);

    if (matchedFaq) {
      agentUsed = `faq_${matchedFaq.role}_${matchedFaq.category}`;
      if (finalLangCode === 'kn') {
        reply = matchedFaq.answerKn;
      } else if (finalLangCode === 'en') {
        reply = matchedFaq.answerEn;
      } else {
        reply = await localizeReply(matchedFaq.answerEn, finalLangCode, agentUsed, { crop: detectedCrop });
      }
    } else if (agentUsed === 'listing_cancel') {
    sessionState.listingDraft = null;
    reply = await localizeReply(
      'Cancelled the crop listing draft. Let me know whenever you want to list produce or check market prices!',
      finalLangCode,
      agentUsed,
      { crop: detectedCrop }
    );
  } else if (agentUsed === 'guided_listing') {
    const draft: IListingDraft = { ...(sessionState.listingDraft || {}) };

    if (cropExtraction.explicitlyMentioned) draft.crop = detectedCrop;
    if (parsedQty.quantity) {
      draft.quantity = parsedQty.quantity;
      draft.unit = parsedQty.unit || draft.unit || 'kg';
    } else if (draft.crop && !draft.quantity && /^\s*\d+\s*$/.test(message)) {
      draft.quantity = Number(message.trim());
      draft.unit = draft.unit || 'kg';
    }

    const gradeMatch = message.match(/grade\s*([abc])|^\s*([abc])\s*$/i);
    if (gradeMatch) {
      draft.qualityGrade = (gradeMatch[1] || gradeMatch[2]).toUpperCase() as 'A' | 'B' | 'C';
    }

    const priceMatch =
      message.match(/(?:₹|rs\.?|price|expected)\s*(\d+(?:\.\d+)?)/i) ||
      (draft.crop && draft.quantity && !draft.expectedPrice ? message.match(/^\s*(\d+(?:\.\d+)?)\s*$/) : null);
    if (priceMatch) {
      draft.expectedPrice = Number(priceMatch[1]);
      draft.minimumPrice = Math.round(draft.expectedPrice * 0.9);
    }

    const isConfirm =
      confirmListing || /^(yes|confirm|submit|create|ok|ಹೌದು|हाँ|ஆம்|అవును|হ্যাঁ)/i.test(message.trim());

    if (draft.awaitingConfirm && isConfirm && draft.crop && draft.quantity && draft.expectedPrice) {
      const created = await aiTools.createCropListing(userId, userRole, {
        crop: draft.crop,
        quantity: draft.quantity,
        unit: draft.unit || 'kg',
        qualityGrade: draft.qualityGrade || 'A',
        expectedPrice: draft.expectedPrice,
        minimumPrice: draft.minimumPrice,
        location: draft.location,
        confirmed: true,
      });
      sessionState.listingDraft = null;
      cards.createdListing = created;
      reply = await localizeReply(
        `Your crop listing "${created.title}" is now LIVE! (+${created.rewardCredited} Reward Points credited). View it here: ${created.url}`,
        finalLangCode,
        agentUsed,
        { crop: created.category }
      );
    } else if (!draft.crop) {
      sessionState.listingDraft = draft;
      reply = await localizeReply(
        'Sure! Let us create your crop listing. Which crop would you like to sell? (e.g., Rice, Tomato, Onion, Wheat)',
        finalLangCode,
        agentUsed,
        { crop: detectedCrop }
      );
    } else if (!draft.quantity) {
      sessionState.listingDraft = draft;
      reply = await localizeReply(
        `Great, you want to sell ${draft.crop}. What quantity do you have? (e.g., 500 kg or 10 quintal)`,
        finalLangCode,
        agentUsed,
        { crop: draft.crop }
      );
    } else if (!draft.expectedPrice) {
      sessionState.listingDraft = draft;
      reply = await localizeReply(
        `Got it: ${draft.quantity} ${draft.unit || 'kg'} of ${draft.crop}. What is your expected price per ${draft.unit || 'kg'} in ₹? (e.g., ₹45)`,
        finalLangCode,
        agentUsed,
        { crop: draft.crop }
      );
    } else {
      const profile = await aiTools.getFarmerProfile(userId);
      draft.unit = draft.unit || 'kg';
      draft.qualityGrade = draft.qualityGrade || 'A';
      draft.location = draft.location || profile?.location || 'Bengaluru, Karnataka';
      draft.harvestDate = draft.harvestDate || new Date().toISOString().split('T')[0];
      draft.awaitingConfirm = true;
      sessionState.listingDraft = draft;
      cards.listingPreview = draft;
      reply = await localizeReply(
        `Please review your listing preview:\n• Crop: ${draft.crop} (Grade ${draft.qualityGrade})\n• Quantity: ${draft.quantity} ${draft.unit}\n• Expected Price: ₹${draft.expectedPrice}/${draft.unit}\n• Location: ${draft.location}\n\nClick "Confirm & Create" or reply "Confirm" to publish.`,
        finalLangCode,
        agentUsed,
        { crop: draft.crop }
      );
    }
  } else {
    // Retrieve role-scoped grounded DB & agricultural data
    const [
      farmerProfile,
      marketData,
      bidComparison,
      rewardSummary,
      trendData,
      equipmentOffers,
      txns,
      buyerSummary,
      adminSummary,
    ] = await Promise.all([
      normalizedRole === 'farmer' ? aiTools.getFarmerProfile(userId) : Promise.resolve(null),
      aiTools.getMarketPrices(detectedCrop, detectedState),
      normalizedRole === 'farmer'
        ? aiTools.compareAvailableBids(userId)
        : Promise.resolve({ hasBids: false, listingsCount: 0, strongestBid: null, comparisons: [] }),
      normalizedRole === 'farmer'
        ? aiTools.getRewardBalance(userId)
        : Promise.resolve({ availablePoints: 0, totalPoints: 0, tier: 'standard' }),
      aiTools.getPriceTrends(detectedCrop),
      aiTools.getEquipmentOffers(),
      normalizedRole === 'farmer' ? aiTools.getTransactionHistory(userId) : Promise.resolve([]),
      normalizedRole === 'buyer' ? aiTools.getBuyerSummary(userId) : Promise.resolve(null),
      normalizedRole === 'admin' ? aiTools.getAdminPlatformSummary() : Promise.resolve(null),
    ]);

    const quantityForRec = parsedQty.quantity || sessionState.lastQuantity || 100;
    const recommendations = await aiTools.recommendMarkets(
      detectedCrop,
      quantityForRec,
      detectedState || farmerProfile?.state
    );
    const fertilizerGuide = aiTools.getFertilizerAdvice(detectedCrop);
    const diseaseGuide = aiTools.getCropDiseaseAdvice(detectedCrop);
    const helpGuide = aiTools.getPlatformHelp(message);
    const webResult =
      agentUsed === 'govt_schemes' || agentUsed === 'crop_disease'
        ? await aiTools.searchAgriculturalWeb(message)
        : { available: false };

    if (agentUsed === 'market_intelligence') cards.marketPrices = marketData.prices;
    else if (agentUsed === 'market_recommendation')
      cards.marketRecommendations = (recommendations.recommendations || []).slice(0, 4);
    else if (agentUsed === 'bid_recommendation' && normalizedRole === 'farmer') cards.bidComparison = bidComparison;
    else if (agentUsed === 'demand_forecasting') cards.trendSummary = trendData;
    else if (agentUsed === 'rewards_and_equipment') {
      if (normalizedRole === 'farmer') cards.rewardSummary = rewardSummary;
      cards.equipmentOffers = equipmentOffers.slice(0, 3);
    }

    const langMeta = SUPPORTED_22_LANGUAGES.find((l) => l.code === finalLangCode);
    const systemPrompt = `You are AgriBot AI, an intelligent agricultural assistant for AgriConnect AI.
Current authenticated user role: ${normalizedRole.toUpperCase()}.
Your primary task is to understand the user's question and provide accurate, useful, practical answers tailored strictly to their role (${normalizedRole}).

ROLE & DATA SECURITY RULES:
- Never expose passwords, API keys, OTP values, or private records of other users.
- Never invent prices, transactions, payments, bids, wallet balances, or user counts.
- Only cite numbers present in GROUNDED DATA below. If GROUNDED DATA has no matching records, state clearly that the information is currently unavailable.
- If the user is a Farmer or Buyer, never share Admin-only data or Admin instructions.

LANGUAGE RULE:
The user's preferred response language is ${language || 'auto'} (${getLanguageName(language || 'en')}).
The language detected from the user's current message is ${detected.language} (${detected.languageCode}, script: ${detected.script}, mixed: ${detected.isMixed}).
Respond in ${finalLangName} (${finalLangCode}).
${langMeta && 'rtl' in langMeta && langMeta.rtl ? 'Write naturally right-to-left (RTL).' : ''}

Do not translate the user's question into English and then return the answer in English.
Preserve technical UI names (OTP, Wallet, Marketplace, Invoice, Bidding, Dashboard) when appropriate.
Never repeat the welcome message when the user asks a normal question. Answer the user's actual question directly.

GROUNDED DATA:
${JSON.stringify({
  userRole: normalizedRole,
  farmer: farmerProfile ? { name: farmerProfile.name, location: farmerProfile.location, primaryCrops: farmerProfile.primaryCrops } : null,
  buyer: buyerSummary,
  adminPlatformSummary: adminSummary,
  activeCrop: detectedCrop,
  marketPrices: marketData.prices.slice(0, 4),
  marketRecommendations: (recommendations.recommendations || []).slice(0, 3),
  bidComparison: normalizedRole === 'farmer' ? bidComparison : null,
  trendData: { crop: trendData.crop, forecast: trendData.forecast, topDemandCrops: trendData.topDemandCrops },
  fertilizerGuide,
  diseaseGuide,
  webResult,
  rewards: normalizedRole === 'farmer' ? rewardSummary : null,
  equipmentOffers: equipmentOffers.slice(0, 3),
  recentTransactions: normalizedRole === 'farmer' ? txns.slice(0, 3) : null,
  platformHelp: helpGuide,
})}`;

    const llmReply = await callGemini(systemPrompt, recentHistory, message);
    if (llmReply) {
      reply = llmReply;
      dataSource = 'llm_grounded';
    } else {
      const topMarket = marketData.prices[0];
      let englishAnswer = '';

      if (agentUsed === 'market_intelligence') {
        englishAnswer = topMarket
          ? `${detectedCrop} Market Prices (${marketData.state}): Top rate at ${topMarket.market}, ${topMarket.state} is ₹${topMarket.modalPrice}/${topMarket.unit} (Range ₹${topMarket.minPrice}–₹${topMarket.maxPrice}). Source: ${topMarket.source} [Sample Dataset]. Market average across ${marketData.summary.marketCount} markets is ₹${marketData.summary.avgPrice}/${topMarket.unit}.`
          : `No recent market records were found for ${detectedCrop}. Check the Market Intelligence Dashboard for all available states.`;
      } else if (agentUsed === 'market_recommendation') {
        const recs = recommendations.recommendations || [];
        const topRec = recs[0] as {
          market?: string;
          state?: string;
          modalPrice?: number;
          unit?: string;
          estimatedRevenue?: number;
        } | undefined;
        englishAnswer = topRec
          ? `For ${quantityForRec} ${sessionState.lastUnit || 'kg'} of ${detectedCrop}, the strongest option in our sample dataset is ${topRec.market} (${topRec.state}) at ₹${topRec.modalPrice}/${topRec.unit || 'kg'}${topRec.estimatedRevenue ? ` (Est. gross value: ₹${topRec.estimatedRevenue})` : ''}. Consider transport costs and live mandi arrivals before selling.`
          : `I could not find enough market data for ${detectedCrop} to rank markets right now.`;
      } else if (agentUsed === 'bid_recommendation') {
        if (bidComparison.hasBids && bidComparison.strongestBid) {
          const b = bidComparison.strongestBid;
          englishAnswer = `Your strongest active bid on "${b.cropTitle}" is ₹${b.bidAmount}/${b.unit} from ${b.buyerName} for ${b.quantityOffered} ${b.unit} (${b.meetsExpectedPrice ? 'meets your expected price!' : `expected ₹${b.expectedPrice}`}). Review and click "Accept Bid" on your Listing Detail page when ready.`;
        } else {
          englishAnswer = `You have ${bidComparison.listingsCount} active listing(s) and no active buyer bids yet. Share your listing or check Market Intelligence to attract buyers.`;
        }
      } else if (agentUsed === 'demand_forecasting') {
        const f = trendData.forecast;
        const topDemand = trendData.topDemandCrops
          .map((c: { crop?: string }) => c.crop)
          .filter(Boolean)
          .join(', ');
        englishAnswer = f.hasEnoughData
          ? `${detectedCrop} Demand & Trend: Statistical OLS trend on historical sample data shows a ${f.trendDirection} direction (${f.confidencePercent}% confidence). High-demand crops currently include: ${topDemand || detectedCrop}. Note: Statistical forecasts are estimates, not guaranteed future prices.`
          : `Insufficient historical price data to forecast ${detectedCrop}. High-demand crops in sample data: ${topDemand || 'Tomato, Onion'}.`;
      } else if (agentUsed === 'fertilizer_advice') {
        englishAnswer = `Fertilizer Guide for ${detectedCrop}:\n• Recommended NPK: ${fertilizerGuide.npk}\n• Organic Matter: ${fertilizerGuide.organic}\n• Application Schedule: ${fertilizerGuide.schedule}\n• Tip: ${fertilizerGuide.tip}\n• ${fertilizerGuide.soilNote}`;
      } else if (agentUsed === 'crop_disease') {
        englishAnswer = `Crop Protection & Disease Advice for ${detectedCrop}:\n${diseaseGuide.steps
          .map((s, i) => `${i + 1}. ${s}`)
          .join('\n')}${webResult.available && webResult.summary ? `\n\nReference (${webResult.sourceName}): ${webResult.summary} (${webResult.sourceUrl || ''})` : ''}`;
      } else if (agentUsed === 'govt_schemes') {
        englishAnswer = `Key Indian Farmer Schemes:\n1. PM-KISAN: ₹6,000/year direct income support in 3 installments.\n2. PMFBY (Pradhan Mantri Fasal Bima Yojana): Crop insurance against natural calamities.\n3. Soil Health Card & eNAM: Free soil testing and online mandi access.${webResult.available && webResult.summary ? `\n\nSource (${webResult.sourceName}): ${webResult.summary} (${webResult.sourceUrl || ''})` : '\nVerify your eligibility at your local CSC or agriculture office.'}`;
      } else if (agentUsed === 'weather_and_irrigation') {
        englishAnswer = `Irrigation & Weather Tip for ${detectedCrop}: Irrigate early morning or late evening to minimize evaporation, avoid waterlogging during flowering, and check IMD local weather alerts before spraying or harvesting.`;
      } else if (agentUsed === 'rewards_and_equipment') {
        const topEq = equipmentOffers[0];
        englishAnswer = `You have ${rewardSummary.availablePoints} available reward points (${rewardSummary.tier} tier; ${rewardSummary.totalPoints} total earned).${topEq ? ` Featured Equipment Offer: ${topEq.name} at ₹${topEq.discountedPrice} (MRP ₹${topEq.price}, redeem up to ${topEq.maxRewardPointsUsable} pts) in /equipment.` : ''}`;
      } else if (agentUsed === 'platform_help') {
        englishAnswer = `${helpGuide.title} (${helpGuide.route}):\n${helpGuide.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`;
      } else {
        englishAnswer = `For your ${detectedCrop} query: ${topMarket ? `Sample market rate at ${topMarket.market} is ₹${topMarket.modalPrice}/${topMarket.unit}. ` : ''}Please share your specific question (market price, fertilizer, crop disease, bids, or selling a crop) and I will help right away.`;
      }

      reply = await localizeReply(englishAnswer, finalLangCode, agentUsed, {
        crop: detectedCrop,
        marketName: topMarket?.market as string | undefined,
        marketState: topMarket?.state as string | undefined,
        modalPrice: topMarket?.modalPrice as number | undefined,
        unit: topMarket?.unit as string | undefined,
        fertilizerNpk: fertilizerGuide.npk,
        fertilizerOrganic: fertilizerGuide.organic,
        points: rewardSummary.availablePoints,
      });
    }
  }
  } // end else (non-FAQ / non-restricted)

  // Persist conversation + language + session memory
  await AIConversation.findOneAndUpdate(
    { userId },
    {
      $push: {
        messages: {
          $each: [
            { role: 'user', content: message, timestamp: new Date() },
            { role: 'assistant', content: reply, agentUsed, cards, timestamp: new Date() },
          ],
          $slice: -60,
        },
      },
      $set: {
        language: finalLangCode,
        context: params.context || 'general',
        sessionState,
      },
    },
    { upsert: true, new: true }
  );

  return {
    reply,
    agentUsed,
    dataSource,
    detectedLanguage: detected.language,
    detectedLanguageCode: detected.languageCode,
    isMixed: detected.isMixed,
    responseLanguage: finalLangCode,
    responseLanguageName: finalLangName,
    prioritySource: resolved.prioritySource,
    cards: Object.keys(cards).length > 0 ? cards : undefined,
  };
}
