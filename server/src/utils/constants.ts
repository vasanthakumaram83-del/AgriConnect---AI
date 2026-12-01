export const CROP_CATEGORIES = [
  'Rice',
  'Wheat',
  'Tomato',
  'Onion',
  'Potato',
  'Cotton',
  'Sugarcane',
  'Maize',
  'Coconut',
  'Arecanut',
  'Pepper',
  'Coffee',
  'Other',
] as const;

export const QUALITY_GRADES = ['A', 'B', 'C'] as const;
export const QUANTITY_UNITS = ['kg', 'quintal', 'ton'] as const;

export const PRODUCT_STATUSES = [
  'draft',
  'active',
  'bidding',
  'bid_accepted',
  'sold',
  'expired',
  'cancelled',
] as const;

export const BUYER_TYPES = [
  'retailer',
  'wholesaler',
  'distributor',
  'food_processor',
  'agri_business',
  'consumer',
] as const;

export const EQUIPMENT_CATEGORIES = [
  'tools',
  'seeds',
  'fertilizers',
  'irrigation',
  'sprayers',
  'harvesting',
  'machinery',
  'other',
] as const;

export const REWARD_POINTS = {
  REGISTRATION: 100,
  PROFILE_COMPLETE: 150,
  LISTING_CREATED: 25,
  SALE_COMPLETED: 200,
  ACCURATE_INFO_BONUS: 50,
} as const;

export const PLATFORM_FEE_RATE = 0.015; // 1.5% transparent direct platform fee (0% for farmer registration)

export const SUPPORTED_22_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English', bcp47: 'en-IN', sttSupported: true, ttsSupported: true, sampleGreeting: 'Welcome to AgriConnect AI! Sell your crops directly.' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', bcp47: 'kn-IN', sttSupported: true, ttsSupported: true, sampleGreeting: 'AgriConnect AI ಗೆ ಸ್ವಾಗತ! ನಿಮ್ಮ ಬೆಳೆಗಳನ್ನು ನೇರವಾಗಿ ಮಾರಾಟ ಮಾಡಿ.' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', bcp47: 'hi-IN', sttSupported: true, ttsSupported: true, sampleGreeting: 'AgriConnect AI में आपका स्वागत है! अपनी फसलें सीधे बेचें।' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', bcp47: 'bn-IN', sttSupported: true, ttsSupported: true, sampleGreeting: 'AgriConnect AI-তে স্বাগতম! আপনার ফসল সরাসরি বিক্রি করুন।' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', bcp47: 'ta-IN', sttSupported: true, ttsSupported: true, sampleGreeting: 'AgriConnect AI-க்கு வரவேற்கிறோம்! உங்கள் பயிர்களை நேரடியாக விற்கவும்.' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', bcp47: 'te-IN', sttSupported: true, ttsSupported: true, sampleGreeting: 'AgriConnect AI కి స్వాగతం! మీ పంటలను నేరుగా విక్రయించండి.' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', bcp47: 'ml-IN', sttSupported: true, ttsSupported: true, sampleGreeting: 'AgriConnect AI-ലേക്ക് സ്വാഗതം! നിങ്ങളുടെ വിളകൾ നേരിട്ട് വിൽക്കൂ.' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', bcp47: 'mr-IN', sttSupported: true, ttsSupported: true, sampleGreeting: 'AgriConnect AI मध्ये आपले स्वागत आहे! तुमची पिके थेट विका.' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', bcp47: 'pa-IN', sttSupported: true, ttsSupported: false, sampleGreeting: 'AgriConnect AI ਵਿੱਚ ਜੀ ਆਇਆਂ ਨੂੰ! ਆਪਣੀਆਂ ਫ਼ਸਲਾਂ ਸਿੱਧੀਆਂ ਵੇਚੋ।' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', bcp47: 'gu-IN', sttSupported: true, ttsSupported: true, sampleGreeting: 'AgriConnect AI માં આપનું સ્વાગત છે! તમારા પાક સીધા વેચો.' },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', bcp47: 'or-IN', sttSupported: false, ttsSupported: false, sampleGreeting: 'AgriConnect AI କୁ ସ୍ୱାଗତ! ଆପଣଙ୍କ ଫସଲ ସିଧାସଳଖ ବିକ୍ରି କରନ୍ତୁ।' },
  { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া', bcp47: 'as-IN', sttSupported: false, ttsSupported: false, sampleGreeting: 'AgriConnect AI লৈ স্বাগতম! আপোনাৰ শস্য পোনপটীয়াকৈ বিক্ৰী কৰক।' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', bcp47: 'ur-IN', rtl: true, sttSupported: true, ttsSupported: true, sampleGreeting: 'AgriConnect AI میں خوش آمدید! اپنی فصلیں براہِ راست فروخت کریں۔' },
  { code: 'sa', name: 'Sanskrit', nativeName: 'संस्कृतम्', bcp47: 'sa-IN', sttSupported: false, ttsSupported: false, sampleGreeting: 'AgriConnect AI मध्ये स्वागतम्!' },
  { code: 'ks', name: 'Kashmiri', nativeName: 'कॉशुर', bcp47: 'ks-IN', rtl: true, sttSupported: false, ttsSupported: false, sampleGreeting: 'AgriConnect AI منز خۄش آمدید!' },
  { code: 'kok', name: 'Konkani', nativeName: 'कोंकणी', bcp47: 'kok-IN', sttSupported: false, ttsSupported: false, sampleGreeting: 'AgriConnect AI मध्ये येवकार!' },
  { code: 'ne', name: 'Nepali', nativeName: 'नेपाली', bcp47: 'ne-NP', sttSupported: true, ttsSupported: false, sampleGreeting: 'AgriConnect AI मा स्वागत छ! आफ्नो बाली सिधै बेच्नुहोस्।' },
  { code: 'sd', name: 'Sindhi', nativeName: 'سنڌي', bcp47: 'sd-IN', rtl: true, sttSupported: false, ttsSupported: false, sampleGreeting: 'AgriConnect AI ۾ ڀليڪار!' },
  { code: 'doi', name: 'Dogri', nativeName: 'डोगरी', bcp47: 'doi-IN', sttSupported: false, ttsSupported: false, sampleGreeting: 'AgriConnect AI च तुंदा स्वागत ऐ!' },
  { code: 'brx', name: 'Bodo', nativeName: 'बड़ो', bcp47: 'brx-IN', sttSupported: false, ttsSupported: false, sampleGreeting: 'AgriConnect AI आव बरायबाय!' },
  { code: 'sat', name: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ', bcp47: 'sat-IN', sttSupported: false, ttsSupported: false, sampleGreeting: 'AgriConnect AI ᱨᱮ ᱥᱟᱹᱜᱩᱱ ᱫᱟᱨᱟᱢ!' },
  { code: 'mai', name: 'Maithili', nativeName: 'मैथिली', bcp47: 'mai-IN', sttSupported: false, ttsSupported: false, sampleGreeting: 'AgriConnect AI मे अहाँक स्वागत अछि!' },
  { code: 'mni', name: 'Manipuri', nativeName: 'মৈতৈলোন্', bcp47: 'mni-IN', sttSupported: false, ttsSupported: false, sampleGreeting: 'AgriConnect AI দা তরাম্না ওকচরি!' },
] as const;
