export type ChatbotRole = 'farmer' | 'buyer' | 'admin';

export interface RoleFaqItem {
  id: string;
  role: ChatbotRole;
  category: string;
  questionEn: string;
  answerEn: string;
  questionKn: string;
  answerKn: string;
  keywords: string[];
  phrases: string[];
}

export const FARMER_FAQS: RoleFaqItem[] = [
  {
    id: 'farmer_1',
    role: 'farmer',
    category: 'registration',
    questionEn: 'How do I register as a farmer?',
    answerEn:
      'Open Farmer Registration, enter your details and mobile number, complete OTP verification and submit the registration form.',
    questionKn: 'ನಾನು ರೈತನಾಗಿ ಹೇಗೆ ನೋಂದಾಯಿಸಿಕೊಳ್ಳಬಹುದು?',
    answerKn:
      'Farmer Registration ವಿಭಾಗವನ್ನು ತೆರೆಯಿರಿ. ನಿಮ್ಮ ವೈಯಕ್ತಿಕ ವಿವರಗಳು ಮತ್ತು ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ. OTP ಪರಿಶೀಲನೆಯನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ ನೋಂದಣಿ ಫಾರ್ಮ್ ಸಲ್ಲಿಸಿ.',
    keywords: ['register', 'registration', 'signup', 'sign up', 'account', 'otp', 'ನೋಂದಾಯಿಸ', 'ನೋಂದಣಿ', 'ರೈತನಾಗಿ', 'ಖಾತೆ'],
    phrases: ['register as a farmer', 'farmer registration', 'create farmer account', 'ರೈತನಾಗಿ ಹೇಗೆ ನೋಂದಾಯಿಸಿಕೊಳ್ಳಬಹುದು'],
  },
  {
    id: 'farmer_2',
    role: 'farmer',
    category: 'listings',
    questionEn: 'How do I post my harvested crops?',
    answerEn:
      'Open Post Harvest, enter the crop name, quantity, quality, price and location, add the required photos and submit your listing.',
    questionKn: 'ನನ್ನ ಕೊಯ್ಲು ಮಾಡಿದ ಬೆಳೆಗಳನ್ನು ಹೇಗೆ ಪ್ರಕಟಿಸಬಹುದು?',
    answerKn:
      'Post Harvest ವಿಭಾಗವನ್ನು ತೆರೆಯಿರಿ. ಬೆಳೆಯ ಹೆಸರು, ಪ್ರಮಾಣ, ಗುಣಮಟ್ಟ, ಬೆಲೆ ಮತ್ತು ಸ್ಥಳವನ್ನು ನಮೂದಿಸಿ. ಅಗತ್ಯವಿರುವ ಫೋಟೋಗಳನ್ನು ಸೇರಿಸಿ ನಿಮ್ಮ ಬೆಳೆಯ ಪಟ್ಟಿಯನ್ನು ಪ್ರಕಟಿಸಿ.',
    keywords: ['post', 'harvest', 'harvested', 'publish', 'upload', 'photos', 'listing', 'ಕೊಯ್ಲು', 'ಪ್ರಕಟಿಸ', 'ಪಟ್ಟಿ', 'ಫೋಟೋ', 'ಹಾಕಬೇಕು'],
    phrases: ['post my harvested crops', 'post harvest', 'post my crop', 'ಕೊಯ್ಲು ಮಾಡಿದ ಬೆಳೆಗಳನ್ನು ಹೇಗೆ ಪ್ರಕಟಿಸಬಹುದು', 'ಬೆಳೆ ಎಲ್ಲಿ ಹಾಕಬೇಕು'],
  },
  {
    id: 'farmer_3',
    role: 'farmer',
    category: 'listings',
    questionEn: 'How can I sell my crops to buyers?',
    answerEn:
      'Publish your crop listing in the Marketplace. Buyers can view your listing and contact you or participate through the available bidding process.',
    questionKn: 'ನನ್ನ ಬೆಳೆಗಳನ್ನು ಖರೀದಿದಾರರಿಗೆ ಹೇಗೆ ಮಾರಾಟ ಮಾಡಬಹುದು?',
    answerKn:
      'ನಿಮ್ಮ ಬೆಳೆಯ ಪಟ್ಟಿಯನ್ನು Marketplace ನಲ್ಲಿ ಪ್ರಕಟಿಸಿ. ಖರೀದಿದಾರರು ನಿಮ್ಮ ಬೆಳೆಯನ್ನು ವೀಕ್ಷಿಸಿ ನಿಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಬಹುದು ಅಥವಾ ಲಭ್ಯವಿರುವ ಬಿಡ್ಡಿಂಗ್ ಪ್ರಕ್ರಿಯೆಯಲ್ಲಿ ಭಾಗವಹಿಸಬಹುದು.',
    keywords: ['sell', 'crops', 'buyers', 'marketplace', 'ಮಾರಾಟ', 'ಮಾರುವುದು', 'ಮಾರಾಟ ಮಾಡೋದು', 'marata', 'madodu', 'bele'],
    phrases: ['sell my crops', 'how to sell crops', 'sell my harvest', 'ಬೆಳೆಗಳನ್ನು ಹೇಗೆ ಮಾರಾಟ ಮಾಡಬಹುದು', 'ಬೆಳೆ ಮಾರಾಟ ಮಾಡೋದು ಹೇಗೆ', 'nanna bele hege marata madodu'],
  },
  {
    id: 'farmer_4',
    role: 'farmer',
    category: 'market',
    questionEn: 'How can I check the current market price of crops?',
    answerEn:
      'Open Mandi Prices or Market Intelligence and select your crop and location to view available market price information.',
    questionKn: 'ಬೆಳೆಗಳ ಪ್ರಸ್ತುತ ಮಾರುಕಟ್ಟೆ ಬೆಲೆಯನ್ನು ಹೇಗೆ ತಿಳಿದುಕೊಳ್ಳಬಹುದು?',
    answerKn:
      'Mandi Prices ಅಥವಾ Market Intelligence ವಿಭಾಗವನ್ನು ತೆರೆಯಿರಿ. ನಿಮ್ಮ ಬೆಳೆಯ ಹೆಸರು ಮತ್ತು ಸ್ಥಳವನ್ನು ಆಯ್ಕೆಮಾಡಿ ಲಭ್ಯವಿರುವ ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ಮಾಹಿತಿಯನ್ನು ವೀಕ್ಷಿಸಿ.',
    keywords: ['check', 'current', 'market', 'price', 'mandi', 'rate', 'ಮಾರುಕಟ್ಟೆ', 'ಬೆಲೆ', 'ಪ್ರಸ್ತುತ', 'ತಿಳಿದುಕೊಳ್ಳಬಹುದು', 'ಮಂಡಿ'],
    phrases: ['current market price', 'check market price', 'mandi prices', 'ಮಾರುಕಟ್ಟೆ ಬೆಲೆಯನ್ನು ಹೇಗೆ ತಿಳಿದುಕೊಳ್ಳಬಹುದು'],
  },
  {
    id: 'farmer_5',
    role: 'farmer',
    category: 'bidding',
    questionEn: 'How do I receive bids from buyers?',
    answerEn:
      'Publish an eligible crop listing. Buyers can place bids if bidding is enabled for that listing. Check the bidding section for offers.',
    questionKn: 'ಖರೀದಿದಾರರಿಂದ ಬಿಡ್ಗಳನ್ನು ಹೇಗೆ ಪಡೆಯಬಹುದು?',
    answerKn:
      'ಬಿಡ್ಡಿಂಗ್ಗೆ ಅನುಮತಿಸಲಾದ ಬೆಳೆಯ ಪಟ್ಟಿಯನ್ನು ಪ್ರಕಟಿಸಿ. ಆ ಪಟ್ಟಿಗೆ ಬಿಡ್ಡಿಂಗ್ ಸೌಲಭ್ಯ ಇದ್ದರೆ ಖರೀದಿದಾರರು ಬಿಡ್ ಮಾಡಬಹುದು. ಬಂದಿರುವ ಬಿಡ್ಗಳನ್ನು Bidding ವಿಭಾಗದಲ್ಲಿ ಪರಿಶೀಲಿಸಿ.',
    keywords: ['receive', 'get', 'bids', 'offers', 'auction', 'ಬಿಡ್ಗಳನ್ನು', 'ಬಿಡ್', 'ಪಡೆಯಬಹುದು', 'ಖರೀದಿದಾರರಿಂದ'],
    phrases: ['receive bids from buyers', 'how do buyers bid', 'ಬಿಡ್ಗಳನ್ನು ಹೇಗೆ ಪಡೆಯಬಹುದು'],
  },
  {
    id: 'farmer_6',
    role: 'farmer',
    category: 'bidding',
    questionEn: "How do I accept a buyer's bid?",
    answerEn:
      'Review the bid amount and buyer details. If you agree, use the available Accept Bid option and confirm the action.',
    questionKn: 'ಖರೀದಿದಾರರ ಬಿಡ್ ಅನ್ನು ಹೇಗೆ ಸ್ವೀಕರಿಸಬಹುದು?',
    answerKn:
      'ಬಿಡ್ ಮೊತ್ತ ಮತ್ತು ಖರೀದಿದಾರರ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ. ನಿಮಗೆ ಒಪ್ಪಿಗೆಯಿದ್ದರೆ Accept Bid ಆಯ್ಕೆಯನ್ನು ಬಳಸಿ ಮತ್ತು ನಿಮ್ಮ ನಿರ್ಧಾರವನ್ನು ದೃಢೀಕರಿಸಿ.',
    keywords: ['accept', 'approve', 'confirm', 'bid', 'ಸ್ವೀಕರಿಸ', 'ಒಪ್ಪ', 'ಬಿಡ್'],
    phrases: ['accept a buyer bid', "accept a buyer's bid", 'accept bid', 'ಬಿಡ್ ಅನ್ನು ಹೇಗೆ ಸ್ವೀಕರಿಸಬಹುದು'],
  },
  {
    id: 'farmer_7',
    role: 'farmer',
    category: 'transactions',
    questionEn: 'How can I check my sales and transactions?',
    answerEn:
      'Open Sales & Transactions or Transaction History to view your available sales and payment records.',
    questionKn: 'ನನ್ನ ಮಾರಾಟ ಮತ್ತು ವಹಿವಾಟುಗಳ ವಿವರಗಳನ್ನು ಹೇಗೆ ಪರಿಶೀಲಿಸಬಹುದು?',
    answerKn:
      'ನಿಮ್ಮ ಮಾರಾಟ ಮತ್ತು ಪಾವತಿ ದಾಖಲೆಗಳನ್ನು ವೀಕ್ಷಿಸಲು Sales & Transactions ಅಥವಾ Transaction History ವಿಭಾಗವನ್ನು ತೆರೆಯಿರಿ.',
    keywords: ['sales', 'transactions', 'history', 'records', 'orders', 'ಮಾರಾಟ', 'ವಹಿವಾಟುಗಳ', 'ದಾಖಲೆ', 'ಪರಿಶೀಲಿಸ'],
    phrases: ['check my sales and transactions', 'sales and transactions', 'transaction history', 'ಮಾರಾಟ ಮತ್ತು ವಹಿವಾಟುಗಳ ವಿವರಗಳನ್ನು ಹೇಗೆ ಪರಿಶೀಲಿಸಬಹುದು'],
  },
  {
    id: 'farmer_8',
    role: 'farmer',
    category: 'transactions',
    questionEn: 'How do I receive payment for my crops?',
    answerEn:
      'Payment processing depends on the transaction and configured payment method. Check your transaction status and payment details in the app.',
    questionKn: 'ನನ್ನ ಬೆಳೆಗಳ ಮಾರಾಟದ ಹಣವನ್ನು ಹೇಗೆ ಪಡೆಯಬಹುದು?',
    answerKn:
      'ಪಾವತಿ ಪ್ರಕ್ರಿಯೆಯು ವಹಿವಾಟು ಮತ್ತು ಬಳಸುವ ಪಾವತಿ ವಿಧಾನದ ಮೇಲೆ ಅವಲಂಬಿತವಾಗಿರುತ್ತದೆ. ಆ್ಯಪ್ನಲ್ಲಿ ನಿಮ್ಮ ವಹಿವಾಟಿನ ಸ್ಥಿತಿ ಮತ್ತು ಪಾವತಿ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.',
    keywords: ['receive', 'payment', 'money', 'paid', 'settlement', 'ಹಣವನ್ನು', 'ಪಾವತಿ', 'ಪಡೆಯಬಹುದು'],
    phrases: ['receive payment for my crops', 'get paid', 'ಹಣವನ್ನು ಹೇಗೆ ಪಡೆಯಬಹುದು'],
  },
  {
    id: 'farmer_9',
    role: 'farmer',
    category: 'transactions',
    questionEn: 'How can I download my invoice?',
    answerEn:
      'Open the Invoices section, select the required transaction and use the available invoice download option.',
    questionKn: 'ನನ್ನ ಇನ್ವಾಯ್ಸ್ ಅನ್ನು ಹೇಗೆ ಡೌನ್ಲೋಡ್ ಮಾಡಬಹುದು?',
    answerKn:
      'Invoices ವಿಭಾಗವನ್ನು ತೆರೆಯಿರಿ. ಅಗತ್ಯವಿರುವ ವಹಿವಾಟನ್ನು ಆಯ್ಕೆಮಾಡಿ ಮತ್ತು ಲಭ್ಯವಿರುವ Download Invoice ಆಯ್ಕೆಯನ್ನು ಬಳಸಿ.',
    keywords: ['download', 'invoice', 'bill', 'pdf', 'receipt', 'ಇನ್ವಾಯ್ಸ್', 'ಡೌನ್ಲೋಡ್'],
    phrases: ['download my invoice', 'download invoice', 'ಇನ್ವಾಯ್ಸ್ ಅನ್ನು ಹೇಗೆ ಡೌನ್ಲೋಡ್ ಮಾಡಬಹುದು'],
  },
  {
    id: 'farmer_10',
    role: 'farmer',
    category: 'rewards',
    questionEn: 'How can I earn reward points?',
    answerEn:
      "Check the Sales & Rewards section for eligible activities and available reward points. Points awarded depend on the platform's configured reward rules.",
    questionKn: 'ನಾನು ರಿವಾರ್ಡ್ ಪಾಯಿಂಟ್ಗಳನ್ನು ಹೇಗೆ ಗಳಿಸಬಹುದು?',
    answerKn:
      'ಅರ್ಹ ಚಟುವಟಿಕೆಗಳು ಮತ್ತು ಲಭ್ಯವಿರುವ ರಿವಾರ್ಡ್ ಪಾಯಿಂಟ್ಗಳನ್ನು ತಿಳಿಯಲು Sales & Rewards ವಿಭಾಗವನ್ನು ಪರಿಶೀಲಿಸಿ. ದೊರೆಯುವ ಪಾಯಿಂಟ್ಗಳು ಪ್ಲಾಟ್ಫಾರ್ಮ್ನ ಬಹುಮಾನ ನಿಯಮಗಳನ್ನು ಅವಲಂಬಿಸಿರುತ್ತವೆ.',
    keywords: ['earn', 'reward', 'points', 'bonus', 'ರಿವಾರ್ಡ್', 'ಪಾಯಿಂಟ್', 'ಗಳಿಸಬಹುದು', 'ಬಹುಮಾನ'],
    phrases: ['earn reward points', 'reward points', 'ರಿವಾರ್ಡ್ ಪಾಯಿಂಟ್ಗಳನ್ನು ಹೇಗೆ ಗಳಿಸಬಹುದು'],
  },
  {
    id: 'farmer_11',
    role: 'farmer',
    category: 'help',
    questionEn: 'How do I use the AgriBot chatbot?',
    answerEn:
      'Open AgriBot and ask questions about crops, farming, market prices or platform features. Select your preferred language for responses.',
    questionKn: 'AgriBot Chatbot ಅನ್ನು ಹೇಗೆ ಬಳಸಬಹುದು?',
    answerKn:
      'AgriBot ತೆರೆಯಿರಿ ಮತ್ತು ಬೆಳೆಗಳು, ಕೃಷಿ, ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳು ಅಥವಾ ಆ್ಯಪ್ನ ಸೌಲಭ್ಯಗಳ ಬಗ್ಗೆ ಪ್ರಶ್ನೆಗಳನ್ನು ಕೇಳಿ. ಉತ್ತರಗಳಿಗಾಗಿ ನಿಮ್ಮ ಇಷ್ಟದ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
    keywords: ['use', 'agribot', 'chatbot', 'bot', 'assistant', 'ಬಳಸಬಹುದು', 'ಚಾಟ್‌ಬಾಟ್'],
    phrases: ['use the agribot chatbot', 'how to use agribot', 'agribot chatbot ಅನ್ನು ಹೇಗೆ ಬಳಸಬಹುದು'],
  },
  {
    id: 'farmer_12',
    role: 'farmer',
    category: 'equipment',
    questionEn: 'How can I find agricultural equipment?',
    answerEn: 'Open Equipment Shop to view available agricultural equipment and check its details.',
    questionKn: 'ಕೃಷಿ ಉಪಕರಣಗಳನ್ನು ಹೇಗೆ ಹುಡುಕಬಹುದು?',
    answerKn: 'ಲಭ್ಯವಿರುವ ಕೃಷಿ ಉಪಕರಣಗಳನ್ನು ವೀಕ್ಷಿಸಲು Equipment Shop ವಿಭಾಗವನ್ನು ತೆರೆಯಿರಿ ಮತ್ತು ಅವುಗಳ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.',
    keywords: ['find', 'agricultural', 'equipment', 'tools', 'machinery', 'shop', 'ಉಪಕರಣ', 'ಹುಡುಕಬಹುದು'],
    phrases: ['find agricultural equipment', 'equipment shop', 'ಕೃಷಿ ಉಪಕರಣಗಳನ್ನು ಹೇಗೆ ಹುಡುಕಬಹುದು'],
  },
  {
    id: 'farmer_13',
    role: 'farmer',
    category: 'profile',
    questionEn: 'How can I update my farmer profile?',
    answerEn: 'Open your profile settings, update the editable information and save your changes.',
    questionKn: 'ನನ್ನ ರೈತ ಪ್ರೊಫೈಲ್ ಅನ್ನು ಹೇಗೆ ನವೀಕರಿಸಬಹುದು?',
    answerKn: 'ನಿಮ್ಮ Profile Settings ತೆರೆಯಿರಿ. ಬದಲಾಯಿಸಲು ಅನುಮತಿಸಲಾದ ಮಾಹಿತಿಯನ್ನು ನವೀಕರಿಸಿ ಮತ್ತು ಬದಲಾವಣೆಗಳನ್ನು ಉಳಿಸಿ.',
    keywords: ['update', 'edit', 'farmer', 'profile', 'settings', 'ಪ್ರೊಫೈಲ್', 'ನವೀಕರಿಸಬಹುದು'],
    phrases: ['update my farmer profile', 'edit profile', 'ಪ್ರೊಫೈಲ್ ಅನ್ನು ಹೇಗೆ ನವೀಕರಿಸಬಹುದು'],
  },
  {
    id: 'farmer_14',
    role: 'farmer',
    category: 'listings',
    questionEn: 'What should I do if my crop listing is not visible?',
    answerEn:
      'Check whether the listing was submitted successfully, whether it is active and whether it requires approval. Contact support if the issue continues.',
    questionKn: 'ನನ್ನ ಬೆಳೆಯ ಪಟ್ಟಿ ಕಾಣಿಸದಿದ್ದರೆ ನಾನು ಏನು ಮಾಡಬೇಕು?',
    answerKn:
      'ನಿಮ್ಮ ಬೆಳೆಯ ಪಟ್ಟಿಯನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಸಲ್ಲಿಸಲಾಗಿದೆಯೇ, ಅದು ಸಕ್ರಿಯವಾಗಿದೆಯೇ ಮತ್ತು ಅನುಮೋದನೆ ಅಗತ್ಯವಿದೆಯೇ ಎಂಬುದನ್ನು ಪರಿಶೀಲಿಸಿ. ಸಮಸ್ಯೆ ಮುಂದುವರಿದರೆ ಸಹಾಯವಾಣಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ.',
    keywords: ['listing', 'not visible', 'missing', 'hidden', 'approval', 'ಕಾಣಿಸದಿದ್ದರೆ', 'ಕಾಣಿಸುತ್ತಿಲ್ಲ'],
    phrases: ['crop listing is not visible', 'listing not showing', 'ಬೆಳೆಯ ಪಟ್ಟಿ ಕಾಣಿಸದಿದ್ದರೆ'],
  },
  {
    id: 'farmer_15',
    role: 'farmer',
    category: 'farming',
    questionEn: 'How can I get help with farming problems?',
    answerEn:
      'Ask AgriBot about your farming problem. Include your crop name, location and symptoms. For serious crop diseases, consult a qualified agricultural expert.',
    questionKn: 'ಕೃಷಿ ಸಮಸ್ಯೆಗಳಿಗೆ ನಾನು ಹೇಗೆ ಸಹಾಯ ಪಡೆಯಬಹುದು?',
    answerKn:
      'ನಿಮ್ಮ ಕೃಷಿ ಸಮಸ್ಯೆಯ ಬಗ್ಗೆ AgriBot ಅನ್ನು ಕೇಳಿ. ಬೆಳೆಯ ಹೆಸರು, ಸ್ಥಳ ಮತ್ತು ಕಾಣಿಸುತ್ತಿರುವ ಲಕ್ಷಣಗಳನ್ನು ತಿಳಿಸಿ. ಗಂಭೀರ ಬೆಳೆ ರೋಗಗಳಿಗಾಗಿ ಅರ್ಹ ಕೃಷಿ ತಜ್ಞರನ್ನು ಸಂಪರ್ಕಿಸಿ.',
    keywords: ['farming', 'problems', 'help', 'disease', 'symptoms', 'ಸಮಸ್ಯೆಗಳಿಗೆ', 'ಸಹಾಯ', 'ಕೃಷಿ'],
    phrases: ['help with farming problems', 'farming problem', 'ಕೃಷಿ ಸಮಸ್ಯೆಗಳಿಗೆ ನಾನು ಹೇಗೆ ಸಹಾಯ ಪಡೆಯಬಹುದು'],
  },
];

export const BUYER_FAQS: RoleFaqItem[] = [
  {
    id: 'buyer_1',
    role: 'buyer',
    category: 'registration',
    questionEn: 'How do I register as a buyer?',
    answerEn:
      'Open Buyer Registration, enter your required details and mobile number, complete OTP verification and submit the form.',
    questionKn: 'ನಾನು ಖರೀದಿದಾರನಾಗಿ ಹೇಗೆ ನೋಂದಾಯಿಸಿಕೊಳ್ಳಬಹುದು?',
    answerKn:
      'Buyer Registration ತೆರೆಯಿರಿ. ಅಗತ್ಯವಿರುವ ವಿವರಗಳು ಮತ್ತು ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ. OTP ಪರಿಶೀಲನೆಯನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ ಫಾರ್ಮ್ ಸಲ್ಲಿಸಿ.',
    keywords: ['register', 'registration', 'buyer', 'signup', 'otp', 'ಖರೀದಿದಾರನಾಗಿ', 'ನೋಂದಾಯಿಸ'],
    phrases: ['register as a buyer', 'buyer registration', 'ಖರೀದಿದಾರನಾಗಿ ಹೇಗೆ ನೋಂದಾಯಿಸಿಕೊಳ್ಳಬಹುದು'],
  },
  {
    id: 'buyer_2',
    role: 'buyer',
    category: 'marketplace',
    questionEn: 'How can I find crops for purchase?',
    answerEn:
      'Open the Marketplace and browse available crop listings. Use the available filters to find suitable products.',
    questionKn: 'ಖರೀದಿಸಲು ಬೆಳೆಗಳನ್ನು ಹೇಗೆ ಹುಡುಕಬಹುದು?',
    answerKn:
      'Marketplace ವಿಭಾಗವನ್ನು ತೆರೆಯಿರಿ ಮತ್ತು ಲಭ್ಯವಿರುವ ಬೆಳೆಗಳ ಪಟ್ಟಿಯನ್ನು ವೀಕ್ಷಿಸಿ. ನಿಮಗೆ ಬೇಕಾದ ಉತ್ಪನ್ನಗಳನ್ನು ಹುಡುಕಲು ಲಭ್ಯವಿರುವ ಫಿಲ್ಟರ್ಗಳನ್ನು ಬಳಸಿ.',
    keywords: ['find', 'buy', 'purchase', 'vegetables', 'crops', 'browse', 'khareedi', 'madodu', 'ಖರೀದಿಸಲು', 'ಖರೀದಿಸ', 'ಹುಡುಕಬಹುದು'],
    phrases: ['find crops for purchase', 'buy vegetables', 'purchase from farmers', 'ಖರೀದಿಸಲು ಬೆಳೆಗಳನ್ನು ಹೇಗೆ ಹುಡುಕಬಹುದು', 'ಬೆಳೆಗಳನ್ನು ಹೇಗೆ ಖರೀದಿಸಬಹುದು', 'naanu bele hege khareedi madodu'],
  },
  {
    id: 'buyer_3',
    role: 'buyer',
    category: 'marketplace',
    questionEn: 'How can I check crop details?',
    answerEn:
      'Select a crop listing to view its description, quantity, quality, price, location and seller information.',
    questionKn: 'ಬೆಳೆಯ ವಿವರಗಳನ್ನು ಹೇಗೆ ಪರಿಶೀಲಿಸಬಹುದು?',
    answerKn:
      'ಬೆಳೆಯ ಪಟ್ಟಿಯನ್ನು ಆಯ್ಕೆಮಾಡಿ. ಅದರ ವಿವರಣೆ, ಪ್ರಮಾಣ, ಗುಣಮಟ್ಟ, ಬೆಲೆ, ಸ್ಥಳ ಮತ್ತು ಮಾರಾಟಗಾರರ ಮಾಹಿತಿಯನ್ನು ವೀಕ್ಷಿಸಿ.',
    keywords: ['check', 'crop', 'details', 'description', 'quality', 'ವಿವರಗಳನ್ನು', 'ಪರಿಶೀಲಿಸ'],
    phrases: ['check crop details', 'crop details', 'ಬೆಳೆಯ ವಿವರಗಳನ್ನು ಹೇಗೆ ಪರಿಶೀಲಿಸಬಹುದು'],
  },
  {
    id: 'buyer_4',
    role: 'buyer',
    category: 'marketplace',
    questionEn: 'How do I contact a farmer?',
    answerEn:
      'Open the crop listing and use the contact option if it is available. Contact details are shown according to platform permissions.',
    questionKn: 'ನಾನು ರೈತರನ್ನು ಹೇಗೆ ಸಂಪರ್ಕಿಸಬಹುದು?',
    answerKn:
      'ಬೆಳೆಯ ಪಟ್ಟಿಯನ್ನು ತೆರೆಯಿರಿ ಮತ್ತು ಸಂಪರ್ಕ ಆಯ್ಕೆ ಲಭ್ಯವಿದ್ದರೆ ಅದನ್ನು ಬಳಸಿ. ಪ್ಲಾಟ್ಫಾರ್ಮ್ ಅನುಮತಿಸಿದ ಮಾಹಿತಿಯನ್ನಷ್ಟೇ ವೀಕ್ಷಿಸಬಹುದು.',
    keywords: ['contact', 'farmer', 'call', 'phone', 'ಸಂಪರ್ಕಿಸಬಹುದು', 'ರೈತರನ್ನು'],
    phrases: ['contact a farmer', 'call farmer', 'ರೈತರನ್ನು ಹೇಗೆ ಸಂಪರ್ಕಿಸಬಹುದು'],
  },
  {
    id: 'buyer_5',
    role: 'buyer',
    category: 'bidding',
    questionEn: 'How can I place a bid?',
    answerEn:
      'Open an eligible crop listing, enter your bid amount and submit it after reviewing the details.',
    questionKn: 'ನಾನು ಬಿಡ್ ಅನ್ನು ಹೇಗೆ ಸಲ್ಲಿಸಬಹುದು?',
    answerKn:
      'ಬಿಡ್ಡಿಂಗ್ಗೆ ಅನುಮತಿಸಲಾದ ಬೆಳೆಯ ಪಟ್ಟಿಯನ್ನು ತೆರೆಯಿರಿ. ಬಿಡ್ ಮೊತ್ತವನ್ನು ನಮೂದಿಸಿ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿದ ನಂತರ ಸಲ್ಲಿಸಿ.',
    keywords: ['place', 'submit', 'bid', 'offer', 'ಬಿಡ್', 'ಸಲ್ಲಿಸಬಹುದು'],
    phrases: ['place a bid', 'submit a bid', 'ಬಿಡ್ ಅನ್ನು ಹೇಗೆ ಸಲ್ಲಿಸಬಹುದು'],
  },
  {
    id: 'buyer_6',
    role: 'buyer',
    category: 'bidding',
    questionEn: 'How can I know whether my bid was accepted?',
    answerEn:
      'Open your bidding or notification section and check the latest status of your bid.',
    questionKn: 'ನನ್ನ ಬಿಡ್ ಸ್ವೀಕರಿಸಲಾಗಿದೆಯೇ ಎಂದು ಹೇಗೆ ತಿಳಿದುಕೊಳ್ಳಬಹುದು?',
    answerKn:
      'ನಿಮ್ಮ Bidding ಅಥವಾ Notifications ವಿಭಾಗವನ್ನು ತೆರೆಯಿರಿ ಮತ್ತು ನಿಮ್ಮ ಬಿಡ್ನ ಇತ್ತೀಚಿನ ಸ್ಥಿತಿಯನ್ನು ಪರಿಶೀಲಿಸಿ.',
    keywords: ['know', 'whether', 'bid', 'accepted', 'status', 'ಸ್ವೀಕರಿಸಲಾಗಿದೆಯೇ', 'ತಿಳಿದುಕೊಳ್ಳಬಹುದು'],
    phrases: ['whether my bid was accepted', 'bid accepted', 'ಬಿಡ್ ಸ್ವೀಕರಿಸಲಾಗಿದೆಯೇ'],
  },
  {
    id: 'buyer_7',
    role: 'buyer',
    category: 'wallet',
    questionEn: 'How do I add money to my buyer wallet?',
    answerEn:
      'Open Prepaid Wallet, select the available Add Money option, enter the amount and complete the supported payment process.',
    questionKn: 'ನನ್ನ Buyer Wallet ಗೆ ಹಣವನ್ನು ಹೇಗೆ ಸೇರಿಸಬಹುದು?',
    answerKn:
      'Prepaid Wallet ತೆರೆಯಿರಿ. ಲಭ್ಯವಿರುವ Add Money ಆಯ್ಕೆಯನ್ನು ಆರಿಸಿ, ಮೊತ್ತವನ್ನು ನಮೂದಿಸಿ ಮತ್ತು ಬೆಂಬಲಿತ ಪಾವತಿ ಪ್ರಕ್ರಿಯೆಯನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ.',
    keywords: ['add', 'money', 'wallet', 'deposit', 'topup', 'ಹಣವನ್ನು', 'ಸೇರಿಸಬಹುದು', 'ವಾಲೆಟ್'],
    phrases: ['add money to my buyer wallet', 'add money', 'wallet ಗೆ ಹಣವನ್ನು ಹೇಗೆ ಸೇರಿಸಬಹುದು'],
  },
  {
    id: 'buyer_8',
    role: 'buyer',
    category: 'wallet',
    questionEn: 'How can I check my wallet balance?',
    answerEn:
      'Open the Wallet section to view your available balance and wallet transactions.',
    questionKn: 'ನನ್ನ Wallet ಬ್ಯಾಲೆನ್ಸ್ ಅನ್ನು ಹೇಗೆ ಪರಿಶೀಲಿಸಬಹುದು?',
    answerKn:
      'ನಿಮ್ಮ ಲಭ್ಯವಿರುವ ಬ್ಯಾಲೆನ್ಸ್ ಮತ್ತು ವಾಲೆಟ್ ವಹಿವಾಟುಗಳನ್ನು ವೀಕ್ಷಿಸಲು Wallet ವಿಭಾಗವನ್ನು ತೆರೆಯಿರಿ.',
    keywords: ['check', 'wallet', 'balance', 'ಬ್ಯಾಲೆನ್ಸ್', 'ಪರಿಶೀಲಿಸಬಹುದು'],
    phrases: ['check my wallet balance', 'wallet balance', 'wallet ಬ್ಯಾಲೆನ್ಸ್ ಅನ್ನು ಹೇಗೆ ಪರಿಶೀಲಿಸಬಹುದು'],
  },
  {
    id: 'buyer_9',
    role: 'buyer',
    category: 'transactions',
    questionEn: 'How do I check my purchase history?',
    answerEn:
      'Open Transactions or Transaction History to view your purchase records and transaction status.',
    questionKn: 'ನನ್ನ ಖರೀದಿ ಇತಿಹಾಸವನ್ನು ಹೇಗೆ ಪರಿಶೀಲಿಸಬಹುದು?',
    answerKn:
      'ನಿಮ್ಮ ಖರೀದಿ ದಾಖಲೆಗಳು ಮತ್ತು ವಹಿವಾಟಿನ ಸ್ಥಿತಿಯನ್ನು ವೀಕ್ಷಿಸಲು Transactions ಅಥವಾ Transaction History ತೆರೆಯಿರಿ.',
    keywords: ['purchase', 'history', 'orders', 'transactions', 'ಖರೀದಿ', 'ಇತಿಹಾಸವನ್ನು', 'ಪರಿಶೀಲಿಸ'],
    phrases: ['check my purchase history', 'purchase history', 'ಖರೀದಿ ಇತಿಹಾಸವನ್ನು ಹೇಗೆ ಪರಿಶೀಲಿಸಬಹುದು'],
  },
  {
    id: 'buyer_10',
    role: 'buyer',
    category: 'transactions',
    questionEn: 'How can I download a purchase invoice?',
    answerEn:
      'Open Invoices & Payments, select the required purchase and download the available invoice.',
    questionKn: 'ಖರೀದಿಯ ಇನ್ವಾಯ್ಸ್ ಅನ್ನು ಹೇಗೆ ಡೌನ್ಲೋಡ್ ಮಾಡಬಹುದು?',
    answerKn:
      'Invoices & Payments ತೆರೆಯಿರಿ. ಅಗತ್ಯವಿರುವ ಖರೀದಿಯನ್ನು ಆಯ್ಕೆಮಾಡಿ ಮತ್ತು ಲಭ್ಯವಿರುವ ಇನ್ವಾಯ್ಸ್ ಅನ್ನು ಡೌನ್ಲೋಡ್ ಮಾಡಿ.',
    keywords: ['download', 'purchase', 'invoice', 'bill', 'ಇನ್ವಾಯ್ಸ್', 'ಡೌನ್ಲೋಡ್'],
    phrases: ['download a purchase invoice', 'purchase invoice', 'ಖರೀದಿಯ ಇನ್ವಾಯ್ಸ್ ಅನ್ನು ಹೇಗೆ ಡೌನ್ಲೋಡ್ ಮಾಡಬಹುದು'],
  },
  {
    id: 'buyer_11',
    role: 'buyer',
    category: 'transactions',
    questionEn: 'What should I do if my payment fails?',
    answerEn:
      'Check your payment status and bank or wallet records before trying again. Avoid making a duplicate payment. Contact support if money was deducted but the transaction failed.',
    questionKn: 'ನನ್ನ ಪಾವತಿ ವಿಫಲವಾದರೆ ನಾನು ಏನು ಮಾಡಬೇಕು?',
    answerKn:
      'ಮತ್ತೆ ಪಾವತಿಸುವ ಮೊದಲು ಪಾವತಿಯ ಸ್ಥಿತಿ ಮತ್ತು ಬ್ಯಾಂಕ್ ಅಥವಾ ವಾಲೆಟ್ ದಾಖಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ. ಒಂದೇ ಪಾವತಿಯನ್ನು ಮರುಮಾಡಬೇಡಿ. ಹಣ ಕಡಿತಗೊಂಡಿದ್ದರೂ ವಹಿವಾಟು ವಿಫಲವಾಗಿದ್ದರೆ ಸಹಾಯವಾಣಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ.',
    keywords: ['payment', 'fails', 'failed', 'deducted', 'refund', 'ಪಾವತಿ', 'ವಿಫಲವಾದರೆ'],
    phrases: ['payment fails', 'payment failed', 'ಪಾವತಿ ವಿಫಲವಾದರೆ'],
  },
  {
    id: 'buyer_12',
    role: 'buyer',
    category: 'equipment',
    questionEn: 'How can I find agricultural equipment?',
    answerEn:
      'Open Equipment Shop, browse available equipment and review the product details before purchasing.',
    questionKn: 'ಕೃಷಿ ಉಪಕರಣಗಳನ್ನು ಹೇಗೆ ಹುಡುಕಬಹುದು?',
    answerKn:
      'Equipment Shop ತೆರೆಯಿರಿ. ಲಭ್ಯವಿರುವ ಕೃಷಿ ಉಪಕರಣಗಳನ್ನು ವೀಕ್ಷಿಸಿ ಮತ್ತು ಖರೀದಿಸುವ ಮೊದಲು ಉತ್ಪನ್ನದ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.',
    keywords: ['find', 'agricultural', 'equipment', 'tools', 'shop', 'ಉಪಕರಣ', 'ಹುಡುಕಬಹುದು'],
    phrases: ['find agricultural equipment', 'equipment shop', 'ಕೃಷಿ ಉಪಕರಣಗಳನ್ನು ಹೇಗೆ ಹುಡುಕಬಹುದು'],
  },
  {
    id: 'buyer_13',
    role: 'buyer',
    category: 'market',
    questionEn: 'How can I compare crop prices?',
    answerEn:
      'Use Market Intelligence or Mandi Prices to compare available market price information for different crops and locations.',
    questionKn: 'ಬೆಳೆಗಳ ಬೆಲೆಗಳನ್ನು ಹೇಗೆ ಹೋಲಿಸಬಹುದು?',
    answerKn:
      'ವಿವಿಧ ಬೆಳೆಗಳು ಮತ್ತು ಸ್ಥಳಗಳ ಲಭ್ಯವಿರುವ ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ಮಾಹಿತಿಯನ್ನು ಹೋಲಿಸಲು Market Intelligence ಅಥವಾ Mandi Prices ಬಳಸಿ.',
    keywords: ['compare', 'crop', 'prices', 'mandi', 'market', 'ಹೋಲಿಸಬಹುದು', 'ಬೆಲೆಗಳನ್ನು'],
    phrases: ['compare crop prices', 'ಬೆಳೆಗಳ ಬೆಲೆಗಳನ್ನು ಹೇಗೆ ಹೋಲಿಸಬಹುದು'],
  },
  {
    id: 'buyer_14',
    role: 'buyer',
    category: 'profile',
    questionEn: 'How can I update my buyer profile?',
    answerEn:
      'Open Profile Settings, edit the information that can be changed and save the updates.',
    questionKn: 'ನನ್ನ Buyer Profile ಅನ್ನು ಹೇಗೆ ನವೀಕರಿಸಬಹುದು?',
    answerKn:
      'Profile Settings ತೆರೆಯಿರಿ. ಬದಲಾಯಿಸಲು ಅನುಮತಿಸಲಾದ ಮಾಹಿತಿಯನ್ನು ತಿದ್ದುಪಡಿ ಮಾಡಿ ಮತ್ತು ನವೀಕರಣಗಳನ್ನು ಉಳಿಸಿ.',
    keywords: ['update', 'buyer', 'profile', 'settings', 'ನವೀಕರಿಸಬಹುದು', 'ಪ್ರೊಫೈಲ್'],
    phrases: ['update my buyer profile', 'buyer profile', 'buyer profile ಅನ್ನು ಹೇಗೆ ನವೀಕರಿಸಬಹುದು'],
  },
  {
    id: 'buyer_15',
    role: 'buyer',
    category: 'help',
    questionEn: 'What should I do if a farmer does not respond?',
    answerEn:
      "Check the contact or transaction status and use the platform's available support option if you need assistance.",
    questionKn: 'ರೈತರು ಪ್ರತಿಕ್ರಿಯಿಸದಿದ್ದರೆ ನಾನು ಏನು ಮಾಡಬೇಕು?',
    answerKn:
      'ಸಂಪರ್ಕ ಅಥವಾ ವಹಿವಾಟಿನ ಸ್ಥಿತಿಯನ್ನು ಪರಿಶೀಲಿಸಿ. ಸಹಾಯ ಬೇಕಾದರೆ ಪ್ಲಾಟ್ಫಾರ್ಮ್ನಲ್ಲಿ ಲಭ್ಯವಿರುವ ಸಹಾಯ ಆಯ್ಕೆಯನ್ನು ಬಳಸಿ.',
    keywords: ['farmer', 'not respond', 'no response', 'reply', 'ಪ್ರತಿಕ್ರಿಯಿಸದಿದ್ದರೆ'],
    phrases: ['farmer does not respond', 'ರೈತರು ಪ್ರತಿಕ್ರಿಯಿಸದಿದ್ದರೆ'],
  },
];

export const ADMIN_FAQS: RoleFaqItem[] = [
  {
    id: 'admin_1',
    role: 'admin',
    category: 'admin',
    questionEn: 'How can I access the Admin Dashboard?',
    answerEn: 'Open the Admin Login page and sign in using your authorized administrator credentials.',
    questionKn: 'Admin Dashboard ಅನ್ನು ಹೇಗೆ ತೆರೆಯಬಹುದು?',
    answerKn: 'Admin Login ಪುಟವನ್ನು ತೆರೆಯಿರಿ ಮತ್ತು ಅಧಿಕೃತ ನಿರ್ವಾಹಕ ಲಾಗಿನ್ ವಿವರಗಳನ್ನು ಬಳಸಿ ಪ್ರವೇಶಿಸಿ.',
    keywords: ['access', 'open', 'admin', 'dashboard', 'login', 'ತೆರೆಯಬಹುದು'],
    phrases: ['access the admin dashboard', 'admin dashboard ಅನ್ನು ಹೇಗೆ ತೆರೆಯಬಹುದು'],
  },
  {
    id: 'admin_2',
    role: 'admin',
    category: 'admin',
    questionEn: 'How can I view registered farmers?',
    answerEn: 'Open the User Management section and select the Farmer category to view permitted farmer records.',
    questionKn: 'ನೋಂದಾಯಿತ ರೈತರ ವಿವರಗಳನ್ನು ಹೇಗೆ ವೀಕ್ಷಿಸಬಹುದು?',
    answerKn: 'User Management ವಿಭಾಗವನ್ನು ತೆರೆಯಿರಿ ಮತ್ತು ಅನುಮತಿಸಲಾದ ರೈತರ ದಾಖಲೆಗಳನ್ನು ವೀಕ್ಷಿಸಲು Farmer ವಿಭಾಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
    keywords: ['view', 'show', 'registered', 'farmers', 'ನೋಂದಾಯಿತ', 'ರೈತರ', 'ವೀಕ್ಷಿಸಬಹುದು', 'ನೋಡಬಹುದು'],
    phrases: ['view registered farmers', 'show registered farmers', 'ನೋಂದಾಯಿತ ರೈತರ ವಿವರಗಳನ್ನು ಹೇಗೆ ವೀಕ್ಷಿಸಬಹುದು', 'ನೋಂದಾಯಿತ ರೈತರನ್ನು ಹೇಗೆ ನೋಡಬಹುದು'],
  },
  {
    id: 'admin_3',
    role: 'admin',
    category: 'admin',
    questionEn: 'How can I view registered buyers?',
    answerEn: 'Open User Management and select the Buyer category to view permitted buyer records.',
    questionKn: 'ನೋಂದಾಯಿತ ಖರೀದಿದಾರರ ವಿವರಗಳನ್ನು ಹೇಗೆ ವೀಕ್ಷಿಸಬಹುದು?',
    answerKn: 'User Management ತೆರೆಯಿರಿ ಮತ್ತು ಅನುಮತಿಸಲಾದ ಖರೀದಿದಾರರ ದಾಖಲೆಗಳನ್ನು ವೀಕ್ಷಿಸಲು Buyer ವಿಭಾಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
    keywords: ['view', 'show', 'registered', 'buyers', 'ನೋಂದಾಯಿತ', 'ಖರೀದಿದಾರರ', 'ವೀಕ್ಷಿಸಬಹುದು'],
    phrases: ['view registered buyers', 'how many buyers are registered', 'ನೋಂದಾಯಿತ ಖರೀದಿದಾರರ ವಿವರಗಳನ್ನು ಹೇಗೆ ವೀಕ್ಷಿಸಬಹುದು'],
  },
  {
    id: 'admin_4',
    role: 'admin',
    category: 'admin',
    questionEn: 'How can I manage user accounts?',
    answerEn: 'Use the user management tools to review account information and perform only the actions permitted by your administrator role.',
    questionKn: 'ಬಳಕೆದಾರರ ಖಾತೆಗಳನ್ನು ಹೇಗೆ ನಿರ್ವಹಿಸಬಹುದು?',
    answerKn: 'ಬಳಕೆದಾರರ ಖಾತೆಗಳನ್ನು ಪರಿಶೀಲಿಸಲು User Management ಸಾಧನಗಳನ್ನು ಬಳಸಿ. ನಿಮ್ಮ ನಿರ್ವಾಹಕ ಹುದ್ದೆಗೆ ಅನುಮತಿಸಲಾದ ಕ್ರಮಗಳನ್ನು ಮಾತ್ರ ಕೈಗೊಳ್ಳಿ.',
    keywords: ['manage', 'user', 'accounts', 'ಬಳಕೆದಾರರ', 'ಖಾತೆಗಳನ್ನು', 'ನಿರ್ವಹಿಸಬಹುದು'],
    phrases: ['manage user accounts', 'ಬಳಕೆದಾರರ ಖಾತೆಗಳನ್ನು ಹೇಗೆ ನಿರ್ವಹಿಸಬಹುದು'],
  },
  {
    id: 'admin_5',
    role: 'admin',
    category: 'admin',
    questionEn: 'How can I monitor crop listings?',
    answerEn: 'Open the product or crop management section to review published listings and their statuses.',
    questionKn: 'ಬೆಳೆಗಳ ಪಟ್ಟಿಗಳನ್ನು ಹೇಗೆ ಮೇಲ್ವಿಚಾರಣೆ ಮಾಡಬಹುದು?',
    answerKn: 'ಪ್ರಕಟಿಸಲಾದ ಬೆಳೆಗಳ ಪಟ್ಟಿಗಳು ಮತ್ತು ಅವುಗಳ ಸ್ಥಿತಿಯನ್ನು ಪರಿಶೀಲಿಸಲು Product Management ಅಥವಾ Crop Management ವಿಭಾಗವನ್ನು ತೆರೆಯಿರಿ.',
    keywords: ['monitor', 'crop', 'listings', 'product', 'ಮೇಲ್ವಿಚಾರಣೆ', 'ಪಟ್ಟಿಗಳನ್ನು'],
    phrases: ['monitor crop listings', 'ಬೆಳೆಗಳ ಪಟ್ಟಿಗಳನ್ನು ಹೇಗೆ ಮೇಲ್ವಿಚಾರಣೆ ಮಾಡಬಹುದು'],
  },
  {
    id: 'admin_6',
    role: 'admin',
    category: 'admin',
    questionEn: 'How can I manage inappropriate crop listings?',
    answerEn: 'Review the reported or flagged listing and use the available moderation actions according to platform policy.',
    questionKn: 'ಅನುಚಿತ ಬೆಳೆ ಪಟ್ಟಿಗಳನ್ನು ಹೇಗೆ ನಿರ್ವಹಿಸಬಹುದು?',
    answerKn: 'ವರದಿಯಾದ ಅಥವಾ ಗುರುತಿಸಲಾದ ಪಟ್ಟಿಯನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಪ್ಲಾಟ್ಫಾರ್ಮ್ ನಿಯಮಗಳ ಪ್ರಕಾರ ಲಭ್ಯವಿರುವ ಪರಿಶೀಲನಾ ಕ್ರಮಗಳನ್ನು ಕೈಗೊಳ್ಳಿ.',
    keywords: ['inappropriate', 'flagged', 'reported', 'moderation', 'listings', 'ಅನುಚಿತ', 'ಪಟ್ಟಿಗಳನ್ನು'],
    phrases: ['manage inappropriate crop listings', 'ಅನುಚಿತ ಬೆಳೆ ಪಟ್ಟಿಗಳನ್ನು ಹೇಗೆ ನಿರ್ವಹಿಸಬಹುದು'],
  },
  {
    id: 'admin_7',
    role: 'admin',
    category: 'admin',
    questionEn: 'How can I monitor live bidding?',
    answerEn: 'Open the bidding management section to review available bids, their status and related crop listings.',
    questionKn: 'ಲೈವ್ ಬಿಡ್ಡಿಂಗ್ ಅನ್ನು ಹೇಗೆ ಮೇಲ್ವಿಚಾರಣೆ ಮಾಡಬಹುದು?',
    answerKn: 'ಲಭ್ಯವಿರುವ ಬಿಡ್ಗಳು, ಅವುಗಳ ಸ್ಥಿತಿ ಮತ್ತು ಸಂಬಂಧಿತ ಬೆಳೆಗಳ ಪಟ್ಟಿಗಳನ್ನು ಪರಿಶೀಲಿಸಲು Bidding Management ವಿಭಾಗವನ್ನು ತೆರೆಯಿರಿ.',
    keywords: ['monitor', 'live', 'bidding', 'bids', 'ಲೈವ್', 'ಬಿಡ್ಡಿಂಗ್', 'ಮೇಲ್ವಿಚಾರಣೆ'],
    phrases: ['monitor live bidding', 'ಲೈವ್ ಬಿಡ್ಡಿಂಗ್ ಅನ್ನು ಹೇಗೆ ಮೇಲ್ವಿಚಾರಣೆ ಮಾಡಬಹುದು'],
  },
  {
    id: 'admin_8',
    role: 'admin',
    category: 'admin',
    questionEn: 'How can I monitor payments and transactions?',
    answerEn: 'Open Transactions & Settlements to review transaction records, payment statuses and settlement information available to your role.',
    questionKn: 'ಪಾವತಿಗಳು ಮತ್ತು ವಹಿವಾಟುಗಳನ್ನು ಹೇಗೆ ಮೇಲ್ವಿಚಾರಣೆ ಮಾಡಬಹುದು?',
    answerKn: 'ನಿಮ್ಮ ಹುದ್ದೆಗೆ ಅನುಮತಿಸಲಾದ ವಹಿವಾಟಿನ ದಾಖಲೆಗಳು, ಪಾವತಿ ಸ್ಥಿತಿಗಳು ಮತ್ತು ಸೆಟಲ್ಮೆಂಟ್ ಮಾಹಿತಿಯನ್ನು ಪರಿಶೀಲಿಸಲು Transactions & Settlements ತೆರೆಯಿರಿ.',
    keywords: ['monitor', 'check', 'payments', 'transactions', 'settlements', 'ಪಾವತಿಗಳು', 'ವಹಿವಾಟುಗಳನ್ನು', 'ಮೇಲ್ವಿಚಾರಣೆ'],
    phrases: ['monitor payments and transactions', 'check transactions', 'ಪಾವತಿಗಳು ಮತ್ತು ವಹಿವಾಟುಗಳನ್ನು ಹೇಗೆ ಮೇಲ್ವಿಚಾರಣೆ ಮಾಡಬಹುದು', 'ವಹಿವಾಟುಗಳನ್ನು ಹೇಗೆ ಪರಿಶೀಲಿಸುವುದು'],
  },
  {
    id: 'admin_9',
    role: 'admin',
    category: 'admin',
    questionEn: 'How can I generate reports?',
    answerEn: 'Open Reports & Analytics, select the available report type and date range, and generate the report.',
    questionKn: 'ವರದಿಗಳನ್ನು ಹೇಗೆ ಸಿದ್ಧಪಡಿಸಬಹುದು?',
    answerKn: 'Reports & Analytics ತೆರೆಯಿರಿ. ಲಭ್ಯವಿರುವ ವರದಿ ಪ್ರಕಾರ ಮತ್ತು ದಿನಾಂಕದ ಅವಧಿಯನ್ನು ಆಯ್ಕೆಮಾಡಿ ವರದಿಯನ್ನು ಸಿದ್ಧಪಡಿಸಿ.',
    keywords: ['generate', 'reports', 'analytics', 'export', 'ವರದಿಗಳನ್ನು', 'ಸಿದ್ಧಪಡಿಸಬಹುದು'],
    phrases: ['generate reports', 'reports and analytics', 'ವರದಿಗಳನ್ನು ಹೇಗೆ ಸಿದ್ಧಪಡಿಸಬಹುದು'],
  },
  {
    id: 'admin_10',
    role: 'admin',
    category: 'admin',
    questionEn: 'How can I manage agricultural equipment listings?',
    answerEn: 'Open Manage Equipment to review, add, update or remove equipment listings according to your permissions.',
    questionKn: 'ಕೃಷಿ ಉಪಕರಣಗಳ ಪಟ್ಟಿಗಳನ್ನು ಹೇಗೆ ನಿರ್ವಹಿಸಬಹುದು?',
    answerKn: 'ನಿಮ್ಮ ಅನುಮತಿಗಳ ಪ್ರಕಾರ ಕೃಷಿ ಉಪಕರಣಗಳ ಪಟ್ಟಿಗಳನ್ನು ಪರಿಶೀಲಿಸಲು, ಸೇರಿಸಲು, ನವೀಕರಿಸಲು ಅಥವಾ ತೆಗೆದುಹಾಕಲು Manage Equipment ತೆರೆಯಿರಿ.',
    keywords: ['manage', 'equipment', 'listings', 'ಉಪಕರಣಗಳ', 'ನಿರ್ವಹಿಸಬಹುದು'],
    phrases: ['manage agricultural equipment listings', 'manage equipment', 'ಕೃಷಿ ಉಪಕರಣಗಳ ಪಟ್ಟಿಗಳನ್ನು ಹೇಗೆ ನಿರ್ವಹಿಸಬಹುದು'],
  },
  {
    id: 'admin_11',
    role: 'admin',
    category: 'admin',
    questionEn: 'How can I monitor platform activity?',
    answerEn: 'Use the Admin Dashboard, notifications and available analytics to monitor platform activity.',
    questionKn: 'ಪ್ಲಾಟ್ಫಾರ್ಮ್ನ ಚಟುವಟಿಕೆಗಳನ್ನು ಹೇಗೆ ಮೇಲ್ವಿಚಾರಣೆ ಮಾಡಬಹುದು?',
    answerKn: 'ಪ್ಲಾಟ್ಫಾರ್ಮ್ನ ಚಟುವಟಿಕೆಗಳನ್ನು ಗಮನಿಸಲು Admin Dashboard, ಅಧಿಸೂಚನೆಗಳು ಮತ್ತು ಲಭ್ಯವಿರುವ ವಿಶ್ಲೇಷಣಾ ಸಾಧನಗಳನ್ನು ಬಳಸಿ.',
    keywords: ['monitor', 'platform', 'activity', 'ಚಟುವಟಿಕೆಗಳನ್ನು', 'ಮೇಲ್ವಿಚಾರಣೆ'],
    phrases: ['monitor platform activity', 'ಪ್ಲಾಟ್ಫಾರ್ಮ್ನ ಚಟುವಟಿಕೆಗಳನ್ನು ಹೇಗೆ ಮೇಲ್ವಿಚಾರಣೆ ಮಾಡಬಹುದು'],
  },
  {
    id: 'admin_12',
    role: 'admin',
    category: 'admin',
    questionEn: 'How can I handle user complaints?',
    answerEn: 'Review the complaint details, verify the available evidence and respond through the authorized support or management workflow.',
    questionKn: 'ಬಳಕೆದಾರರ ದೂರುಗಳನ್ನು ಹೇಗೆ ನಿರ್ವಹಿಸಬಹುದು?',
    answerKn: 'ದೂರಿನ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ, ಲಭ್ಯವಿರುವ ಸಾಕ್ಷ್ಯಗಳನ್ನು ದೃಢೀಕರಿಸಿ ಮತ್ತು ಅಧಿಕೃತ ಸಹಾಯ ಅಥವಾ ನಿರ್ವಹಣಾ ಪ್ರಕ್ರಿಯೆಯ ಮೂಲಕ ಪ್ರತಿಕ್ರಿಯಿಸಿ.',
    keywords: ['handle', 'user', 'complaints', 'disputes', 'ದೂರುಗಳನ್ನು', 'ನಿರ್ವಹಿಸಬಹುದು'],
    phrases: ['handle user complaints', 'ಬಳಕೆದಾರರ ದೂರುಗಳನ್ನು ಹೇಗೆ ನಿರ್ವಹಿಸಬಹುದು'],
  },
  {
    id: 'admin_13',
    role: 'admin',
    category: 'admin',
    questionEn: 'How can I manage reward points?',
    answerEn: 'Open the rewards management section, review reward activity and make changes only according to the configured reward policy and your permissions.',
    questionKn: 'ರಿವಾರ್ಡ್ ಪಾಯಿಂಟ್ಗಳನ್ನು ಹೇಗೆ ನಿರ್ವಹಿಸಬಹುದು?',
    answerKn: 'Rewards Management ವಿಭಾಗವನ್ನು ತೆರೆಯಿರಿ. ರಿವಾರ್ಡ್ ಚಟುವಟಿಕೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ನಿಗದಿಪಡಿಸಿದ ನಿಯಮಗಳು ಹಾಗೂ ನಿಮ್ಮ ಅನುಮತಿಗಳ ಪ್ರಕಾರ ಮಾತ್ರ ಬದಲಾವಣೆ ಮಾಡಿ.',
    keywords: ['manage', 'reward', 'points', 'policy', 'ರಿವಾರ್ಡ್', 'ನಿರ್ವಹಿಸಬಹುದು'],
    phrases: ['manage reward points', 'ರಿವಾರ್ಡ್ ಪಾಯಿಂಟ್ಗಳನ್ನು ಹೇಗೆ ನಿರ್ವಹಿಸಬಹುದು'],
  },
  {
    id: 'admin_14',
    role: 'admin',
    category: 'admin',
    questionEn: 'How can I manage market price information?',
    answerEn: 'Open the market price management tools, review available price records and update information only from verified sources.',
    questionKn: 'ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ಮಾಹಿತಿಯನ್ನು ಹೇಗೆ ನಿರ್ವಹಿಸಬಹುದು?',
    answerKn: 'Market Price Management ಸಾಧನಗಳನ್ನು ತೆರೆಯಿರಿ. ಲಭ್ಯವಿರುವ ಬೆಲೆ ದಾಖಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ದೃಢೀಕೃತ ಮೂಲಗಳಿಂದ ಪಡೆದ ಮಾಹಿತಿಯನ್ನು ಮಾತ್ರ ನವೀಕರಿಸಿ.',
    keywords: ['manage', 'market', 'price', 'information', 'ಮಾರುಕಟ್ಟೆ', 'ಬೆಲೆ', 'ನಿರ್ವಹಿಸಬಹುದು'],
    phrases: ['manage market price information', 'ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ಮಾಹಿತಿಯನ್ನು ಹೇಗೆ ನಿರ್ವಹಿಸಬಹುದು'],
  },
  {
    id: 'admin_15',
    role: 'admin',
    category: 'admin',
    questionEn: 'How can I keep the platform secure?',
    answerEn: 'Use strong administrator credentials, enable appropriate access controls, review suspicious activity and never share passwords or private user information.',
    questionKn: 'ಪ್ಲಾಟ್ಫಾರ್ಮ್ ಅನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಹೇಗೆ ನಿರ್ವಹಿಸಬಹುದು?',
    answerKn: 'ಬಲವಾದ ನಿರ್ವಾಹಕ ಪಾಸ್ವರ್ಡ್ಗಳನ್ನು ಬಳಸಿ, ಸೂಕ್ತ ಪ್ರವೇಶ ನಿಯಂತ್ರಣಗಳನ್ನು ಸಕ್ರಿಯಗೊಳಿಸಿ, ಅನುಮಾನಾಸ್ಪದ ಚಟುವಟಿಕೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಪಾಸ್ವರ್ಡ್ ಅಥವಾ ಬಳಕೆದಾರರ ಖಾಸಗಿ ಮಾಹಿತಿಯನ್ನು ಹಂಚಿಕೊಳ್ಳಬೇಡಿ.',
    keywords: ['keep', 'platform', 'secure', 'security', 'ಸುರಕ್ಷಿತವಾಗಿ', 'ನಿರ್ವಹಿಸಬಹುದು'],
    phrases: ['keep the platform secure', 'ಪ್ಲಾಟ್ಫಾರ್ಮ್ ಅನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಹೇಗೆ ನಿರ್ವಹಿಸಬಹುದು'],
  },
];

const ALL_FAQS_BY_ROLE: Record<ChatbotRole, RoleFaqItem[]> = {
  farmer: FARMER_FAQS,
  buyer: BUYER_FAQS,
  admin: ADMIN_FAQS,
};

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’".,?!:;()\-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Checks whether a non-admin user is asking for protected Admin-only records or functions.
 */
export function isAdminRestrictedQuery(message: string, userRole: string): boolean {
  if (userRole === 'admin') return false;
  const norm = normalizeText(message);
  const adminRestrictedPatterns = [
    /admin\s*(dashboard|login|panel|report|analytics|settlement|user\s*management)/i,
    /(view|show|list|how\s*many).*(registered\s*(farmer|buyer|user)s?)/i,
    /manage\s*(user\s*accounts?|inappropriate\s*crop|reward\s*points|market\s*price|platform\s*activity)/i,
    /(monitor|handle)\s*(live\s*bidding|payments\s*and\s*transactions|user\s*complaints|platform\s*activity)/i,
    /ನೋಂದಾಯಿತ\s*(ರೈತರ|ಖರೀದಿದಾರರ)/i,
    /ಬಳಕೆದಾರರ\s*(ಖಾತೆಗಳನ್ನು|ದೂರುಗಳನ್ನು)/i,
    /ಅನುಚಿತ\s*ಬೆಳೆ/i,
    /Admin\s*Dashboard/i,
  ];
  return adminRestrictedPatterns.some((rx) => rx.test(norm) || rx.test(message));
}

/**
 * Matches a user query to the best FAQ within the user's authorized role.
 * Does NOT match live-data queries (like "today's tomato price", "my wallet balance", "my reward points")
 * so those continue to hit live MongoDB queries.
 */
export function matchRoleFaq(message: string, userRole: ChatbotRole): RoleFaqItem | null {
  const norm = normalizeText(message);

  // Let live data queries pass through to real MongoDB tools
  const isLiveDataQuery =
    /(today'?s?|current)\s+(tomato|onion|rice|potato|wheat|cotton|maize)\s+price/i.test(norm) ||
    /\bwhat is my\s+(wallet balance|reward points|best bid)\b/i.test(norm) ||
    /\bshow\s+(my|all)\s+(bids|transactions|orders|listings)\b/i.test(norm) ||
    /\bmy reward points\b/i.test(norm) ||
    /\bi want to sell\b/i.test(norm);
  if (isLiveDataQuery) return null;

  const faqs = ALL_FAQS_BY_ROLE[userRole] || FARMER_FAQS;
  let best: { item: RoleFaqItem; score: number } | null = null;

  for (const item of faqs) {
    let score = 0;

    // Exact question match (EN or KN)
    if (normalizeText(item.questionEn) === norm || normalizeText(item.questionKn) === norm) {
      return item;
    }

    // Phrase boost
    for (const phrase of item.phrases) {
      if (norm.includes(normalizeText(phrase))) {
        score += 10;
      }
    }

    // Keyword overlap
    for (const kw of item.keywords) {
      const nkw = normalizeText(kw);
      if (nkw && norm.includes(nkw)) {
        score += 3;
      }
    }

    if (score >= 6 && (!best || score > best.score)) {
      best = { item, score };
    }
  }

  return best ? best.item : null;
}
