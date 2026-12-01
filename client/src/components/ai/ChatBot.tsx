import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  Send,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Pause,
  Play,
  Square,
  Sparkles,
  Trash2,
  CheckCircle2,
  ExternalLink,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';
import { api } from '../../config/api';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { LANGUAGES_22 } from '../../config/constants';
import toast from 'react-hot-toast';

interface ChatCards {
  marketPrices?: Array<{
    market: string;
    state: string;
    modalPrice: number;
    minPrice?: number;
    maxPrice?: number;
    unit: string;
    source?: string;
    isSampleData?: boolean;
  }>;
  marketRecommendations?: Array<{
    market: string;
    state: string;
    modalPrice: number;
    unit?: string;
    estimatedRevenue?: number;
    reason?: string;
  }>;
  bidComparison?: {
    hasBids: boolean;
    listingsCount: number;
    strongestBid?: {
      cropTitle: string;
      buyerName: string;
      bidAmount: number;
      quantityOffered: number;
      unit: string;
      meetsExpectedPrice?: boolean;
    };
  };
  listingPreview?: {
    crop?: string;
    quantity?: number;
    unit?: string;
    qualityGrade?: string;
    expectedPrice?: number;
    location?: string;
  };
  createdListing?: {
    id: string;
    title: string;
    url: string;
    rewardCredited?: number;
  };
  rewardSummary?: {
    availablePoints: number;
    tier: string;
  };
  equipmentOffers?: Array<{
    id: string;
    name: string;
    discountedPrice: number;
    price: number;
    maxRewardPointsUsable: number;
  }>;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  agentUsed?: string;
  responseLanguage?: string;
  responseLanguageName?: string;
  cards?: ChatCards;
}

function getWelcomeMessage(langCode: string): Message {
  const isKn = langCode === 'kn';
  return {
    role: 'assistant',
    content: isKn
      ? 'ನಮಸ್ಕಾರ! AgriBot ಗೆ ಸ್ವಾಗತ. ಕೃಷಿ, ಬೆಳೆಗಳ ಪಟ್ಟಿ, ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳು, ಖರೀದಿ, ಮಾರಾಟ ಮತ್ತು AgriConnect AI ಸೌಲಭ್ಯಗಳ ಬಗ್ಗೆ ನಿಮಗೆ ಸಹಾಯ ಮಾಡಬಹುದು. ನಿಮಗೆ ಏನು ತಿಳಿದುಕೊಳ್ಳಬೇಕು?'
      : 'Hello! Welcome to AgriBot. I can help you with farming, crop listings, market prices, buying, selling and AgriConnect AI features. What would you like to know?',
    agentUsed: 'agri_assistant',
    responseLanguage: isKn ? 'kn' : 'en',
  };
}

type FaqCategory = 'all' | 'market' | 'orders' | 'help';

function getRoleSuggestions(role: string | undefined, langCode: string, category: FaqCategory): string[] {
  const isKn = langCode === 'kn';
  if (role === 'admin') {
    const all = isKn
      ? [
          { cat: 'market', q: 'ನೋಂದಾಯಿತ ರೈತರ ವಿವರಗಳನ್ನು ಹೇಗೆ ವೀಕ್ಷಿಸಬಹುದು?' },
          { cat: 'orders', q: 'ಪಾವತಿಗಳು ಮತ್ತು ವಹಿವಾಟುಗಳನ್ನು ಹೇಗೆ ಮೇಲ್ವಿಚಾರಣೆ ಮಾಡಬಹುದು?' },
          { cat: 'orders', q: 'ವರದಿಗಳನ್ನು ಹೇಗೆ ಸಿದ್ಧಪಡಿಸಬಹುದು?' },
          { cat: 'help', q: 'ಕೃಷಿ ಉಪಕರಣಗಳ ಪಟ್ಟಿಗಳನ್ನು ಹೇಗೆ ನಿರ್ವಹಿಸಬಹುದು?' },
          { cat: 'help', q: 'ಪ್ಲಾಟ್ಫಾರ್ಮ್ ಅನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಹೇಗೆ ನಿರ್ವಹಿಸಬಹುದು?' },
        ]
      : [
          { cat: 'market', q: 'How can I view registered farmers?' },
          { cat: 'orders', q: 'How can I monitor payments and transactions?' },
          { cat: 'orders', q: 'How can I generate reports?' },
          { cat: 'help', q: 'How can I manage agricultural equipment listings?' },
          { cat: 'help', q: 'How can I keep the platform secure?' },
        ];
    return all.filter((x) => category === 'all' || x.cat === category).map((x) => x.q);
  }
  if (role === 'buyer') {
    const all = isKn
      ? [
          { cat: 'market', q: 'ಖರೀದಿಸಲು ಬೆಳೆಗಳನ್ನು ಹೇಗೆ ಹುಡುಕಬಹುದು?' },
          { cat: 'market', q: 'ಬೆಳೆಗಳ ಬೆಲೆಗಳನ್ನು ಹೇಗೆ ಹೋಲಿಸಬಹುದು?' },
          { cat: 'orders', q: 'ನಾನು ಬಿಡ್ ಅನ್ನು ಹೇಗೆ ಸಲ್ಲಿಸಬಹುದು?' },
          { cat: 'orders', q: 'ನನ್ನ Wallet ಬ್ಯಾಲೆನ್ಸ್ ಅನ್ನು ಹೇಗೆ ಪರಿಶೀಲಿಸಬಹುದು?' },
          { cat: 'help', q: 'ಖರೀದಿಯ ಇನ್ವಾಯ್ಸ್ ಅನ್ನು ಹೇಗೆ ಡೌನ್ಲೋಡ್ ಮಾಡಬಹುದು?' },
        ]
      : [
          { cat: 'market', q: 'How can I find crops for purchase?' },
          { cat: 'market', q: 'How can I compare crop prices?' },
          { cat: 'orders', q: 'How can I place a bid?' },
          { cat: 'orders', q: 'How can I check my wallet balance?' },
          { cat: 'help', q: 'How can I download a purchase invoice?' },
        ];
    return all.filter((x) => category === 'all' || x.cat === category).map((x) => x.q);
  }
  // Default: Farmer
  const all = isKn
    ? [
        { cat: 'market', q: 'ನನ್ನ ಬೆಳೆಗಳನ್ನು ಖರೀದಿದಾರರಿಗೆ ಹೇಗೆ ಮಾರಾಟ ಮಾಡಬಹುದು?' },
        { cat: 'market', q: 'ಬೆಳೆಗಳ ಪ್ರಸ್ತುತ ಮಾರುಕಟ್ಟೆ ಬೆಲೆಯನ್ನು ಹೇಗೆ ತಿಳಿದುಕೊಳ್ಳಬಹುದು?' },
        { cat: 'orders', q: 'ಖರೀದಿದಾರರ ಬಿಡ್ ಅನ್ನು ಹೇಗೆ ಸ್ವೀಕರಿಸಬಹುದು?' },
        { cat: 'orders', q: 'ನನ್ನ ಇನ್ವಾಯ್ಸ್ ಅನ್ನು ಹೇಗೆ ಡೌನ್ಲೋಡ್ ಮಾಡಬಹುದು?' },
        { cat: 'help', q: 'ನಾನು ರಿವಾರ್ಡ್ ಪಾಯಿಂಟ್ಗಳನ್ನು ಹೇಗೆ ಗಳಿಸಬಹುದು?' },
      ]
    : [
        { cat: 'market', q: "Today's tomato price" },
        { cat: 'market', q: 'How can I sell my crops to buyers?' },
        { cat: 'orders', q: "How do I accept a buyer's bid?" },
        { cat: 'orders', q: 'How can I download my invoice?' },
        { cat: 'help', q: 'How can I earn reward points?' },
      ];
  return all.filter((x) => category === 'all' || x.cat === category).map((x) => x.q);
}

export function ChatBot() {
  const { user } = useAuth();
  const { language, setLanguage } = useLanguage();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [chatLang, setChatLang] = useState<string>(() => sessionStorage.getItem('agriconnect_chat_lang') || 'auto');
  const [lastResponseLang, setLastResponseLang] = useState<string>(language || 'en');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [ttsState, setTtsState] = useState<'idle' | 'speaking' | 'paused'>('idle');
  const [speechError, setSpeechError] = useState('');
  const [apiError, setApiError] = useState('');
  const [lastFailedText, setLastFailedText] = useState('');
  const [faqCategory, setFaqCategory] = useState<FaqCategory>('all');
  const [recognizedReady, setRecognizedReady] = useState(false);
  const [messages, setMessages] = useState<Message[]>(() => [getWelcomeMessage(language || 'en')]);

  const recognitionRef = useRef<unknown>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const effectiveLangCode = chatLang === 'auto' ? lastResponseLang || language || 'en' : chatLang;
  const currentLangMeta = LANGUAGES_22.find((l) => l.code === effectiveLangCode) || LANGUAGES_22[0];

  const handleLanguageChange = (val: string) => {
    setChatLang(val);
    sessionStorage.setItem('agriconnect_chat_lang', val);
    if (val !== 'auto') {
      setLanguage(val);
      setLastResponseLang(val);
    }
  };

  const headerTheme =
    user?.role === 'buyer'
      ? 'bg-gradient-to-r from-blue-700 to-blue-600'
      : user?.role === 'admin'
      ? 'bg-gradient-to-r from-purple-700 to-purple-600'
      : 'bg-gradient-to-r from-[#1B4332] to-[#2D6A4F]';

  // Load persisted conversation history when opened by an authenticated user
  useEffect(() => {
    if (!open || !user || historyLoaded) return;
    api
      .get('/ai/history')
      .then((res) => {
        const hist = res.data?.data as Message[] | undefined;
        if (Array.isArray(hist) && hist.length > 0) {
          setMessages([getWelcomeMessage(effectiveLangCode), ...hist]);
        }
        setHistoryLoaded(true);
      })
      .catch(() => setHistoryLoaded(true));
  }, [open, user, historyLoaded]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const stopSpeech = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setTtsState('idle');
  };

  const pauseOrResumeSpeech = () => {
    if (!('speechSynthesis' in window)) return;
    if (ttsState === 'speaking') {
      window.speechSynthesis.pause();
      setTtsState('paused');
    } else if (ttsState === 'paused') {
      window.speechSynthesis.resume();
      setTtsState('speaking');
    }
  };

  const speakText = (text: string, langCode: string) => {
    const langMeta = LANGUAGES_22.find((l) => l.code === langCode) || LANGUAGES_22[0];
    if (!langMeta.ttsSupported) {
      return;
    }
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const targetBcp47 = langMeta.bcp47 || 'en-IN';
    utterance.lang = targetBcp47;

    // Pick exact matching voice when available in browser
    const voices = window.speechSynthesis.getVoices();
    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase() === targetBcp47.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(`${langMeta.code.toLowerCase()}-`)) ||
      voices.find((v) => v.lang.toLowerCase() === langMeta.code.toLowerCase());
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    utterance.onstart = () => setTtsState('speaking');
    utterance.onend = () => setTtsState('idle');
    utterance.onerror = () => setTtsState('idle');
    window.speechSynthesis.speak(utterance);
  };

  const handleClearHistory = async () => {
    stopSpeech();
    if (user) {
      try {
        await api.delete('/ai/history');
      } catch {
        // ignore network error on local reset
      }
    }
    setMessages([getWelcomeMessage(effectiveLangCode)]);
    setApiError('');
    setLastFailedText('');
    toast.success('Conversation cleared');
  };

  const handleSend = async (customText?: string, confirmListing = false) => {
    const text = (customText ?? input).trim();
    if (!text) return;

    setRecognizedReady(false);
    setSpeechError('');
    setApiError('');
    setLastFailedText('');
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    if (!customText) setInput('');
    setLoading(true);

    try {
      if (!user) {
        const guestReply =
          language === 'kn'
            ? 'ದಯವಿಟ್ಟು ಲಾಗಿನ್ ಮಾಡಿ. ಲಾಗಿನ್ ನಂತರ ನಾನು ನಿಮ್ಮ ಬೆಳೆ ಪಟ್ಟಿ, ಮಾರುಕಟ್ಟೆ ದರ ಮತ್ತು ಬಿಡ್‌ಗಳ ಬಗ್ಗೆ ಸಂಪೂರ್ಣ ಮಾಹಿತಿ ನೀಡಬಲ್ಲೆ.'
            : 'Please log in to unlock personalized bid comparisons, live listing insights, and AI market recommendations!';
        setMessages((prev) => [...prev, { role: 'assistant', content: guestReply, agentUsed: 'farmer_assistant' }]);
        setLoading(false);
        return;
      }

      const res = await api.post('/ai/chat', {
        message: text,
        language: chatLang,
        sttLanguage: listening ? currentLangMeta.code : undefined,
        context: window.location.pathname,
        confirmListing,
      });

      const { reply, agentUsed, cards, responseLanguage, responseLanguageName } = res.data.data;
      const replyLang = responseLanguage || effectiveLangCode;
      setLastResponseLang(replyLang);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: reply, agentUsed, responseLanguage: replyLang, responseLanguageName, cards },
      ]);
      if (voiceEnabled) {
        speakText(reply, replyLang);
      }
    } catch {
      setApiError('AgriBot AI service is temporarily unavailable. Please retry.');
      setLastFailedText(text);
      toast.error('AgriBot is temporarily busy. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const toggleVoiceInput = () => {
    setSpeechError('');
    if (!currentLangMeta.sttSupported) {
      const msg = `Voice input is not supported in browser for ${currentLangMeta.name}. Please type in ${currentLangMeta.nativeName} or switch language.`;
      setSpeechError(msg);
      toast.error(msg);
      return;
    }

    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      toast.error('Voice input requires Chrome or Edge browser with Web Speech API support.');
      return;
    }

    if (listening && recognitionRef.current) {
      (recognitionRef.current as { stop: () => void }).stop();
      setListening(false);
      return;
    }

    const recognition = new SpeechRecognition() as {
      lang: string;
      interimResults: boolean;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: (e: { error?: string }) => void;
      onend: () => void;
      start: () => void;
    };

    recognition.lang = currentLangMeta.bcp47 || 'en-IN';
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      // Display recognized text in the input box so farmer can review/edit before sending
      setInput(transcript);
      setRecognizedReady(true);
      toast.success('Speech recognized! Review or edit and press Send.');
    };
    recognition.onerror = (event) => {
      setListening(false);
      const errMsg =
        event?.error === 'not-allowed'
          ? 'Microphone permission denied. Please allow mic access and retry.'
          : 'Could not recognize speech clearly. Tap mic to retry.';
      setSpeechError(errMsg);
      toast.error(errMsg);
    };
    recognition.onend = () => setListening(false);

    recognitionRef.current = recognition;
    setListening(true);
    try {
      recognition.start();
    } catch {
      setListening(false);
      setSpeechError('Microphone failed to start. Please retry.');
    }
  };

  const roleLabel =
    user?.role === 'admin'
      ? 'Admin Assistant'
      : user?.role === 'buyer'
      ? 'Buyer Assistant'
      : 'Farmer Assistant';

  const suggestedQuestions = getRoleSuggestions(user?.role, effectiveLangCode, faqCategory);

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {!open ? (
        <button
          onClick={() => setOpen(true)}
          aria-label="Open AgriBot AI Assistant"
          className={`flex items-center gap-2.5 ${headerTheme} text-white pl-1.5 pr-4 py-1.5 rounded-full shadow-xl hover:scale-105 transition-all cursor-pointer border-2 border-emerald-300/60`}
        >
          <img
            src="/agribot-avatar.jpg"
            alt="AgriBot AI"
            className="w-10 h-10 rounded-full object-cover border border-white/40 shadow-sm shrink-0"
          />
          <span className="font-bold text-sm">AgriBot AI</span>
          <Sparkles className="w-3.5 h-3.5 text-emerald-200" />
        </button>
      ) : (
        <div className="w-[350px] sm:w-[420px] bg-white rounded-2xl shadow-2xl border border-emerald-200 flex flex-col overflow-hidden max-h-[600px]">
          <div className={`${headerTheme} text-white px-4 py-3 flex items-center justify-between gap-2`}>
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="/agribot-avatar.jpg"
                alt="AgriBot AI"
                className="w-9 h-9 rounded-full object-cover border border-white/40 shadow-sm shrink-0"
              />
              <div className="min-w-0">
                <p className="font-bold text-sm truncate">AgriBot AI • {roleLabel}</p>
                <p className="text-[11px] text-white/80 truncate">23 Languages • Voice • Live Data</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <select
                value={chatLang}
                onChange={(e) => handleLanguageChange(e.target.value)}
                aria-label="Select AI Language"
                className="bg-white/15 text-white text-xs rounded-lg px-2 py-1 focus:outline-none border border-white/20 max-w-[110px]"
              >
                <option value="auto" className="text-gray-900">
                  Auto Detect
                </option>
                {LANGUAGES_22.map((l) => (
                  <option key={l.code} value={l.code} className="text-gray-900">
                    {l.nativeName}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  if (voiceEnabled) stopSpeech();
                  setVoiceEnabled(!voiceEnabled);
                }}
                title={voiceEnabled ? 'Mute auto voice' : 'Enable auto voice'}
                className="p-1.5 hover:bg-white/15 rounded-lg cursor-pointer"
              >
                {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={handleClearHistory}
                title="Clear conversation"
                className="p-1.5 hover:bg-white/15 rounded-lg cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button onClick={() => setOpen(false)} className="p-1 hover:bg-white/15 rounded-lg cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!currentLangMeta.ttsSupported && (
            <div className="bg-amber-50 border-b border-amber-200 px-3 py-1.5 text-[11px] text-amber-800 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Voice output unavailable for {currentLangMeta.name}; using text response.</span>
            </div>
          )}

          {ttsState !== 'idle' && (
            <div className="bg-emerald-50 border-b border-emerald-200 px-3 py-1.5 flex items-center justify-between text-xs text-emerald-900">
              <span className="font-medium">{ttsState === 'speaking' ? 'Speaking response...' : 'Speech paused'}</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={pauseOrResumeSpeech}
                  className="px-2 py-0.5 rounded bg-white border border-emerald-200 flex items-center gap-1 cursor-pointer"
                >
                  {ttsState === 'speaking' ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  {ttsState === 'speaking' ? 'Pause' : 'Resume'}
                </button>
                <button
                  type="button"
                  onClick={stopSpeech}
                  className="px-2 py-0.5 rounded bg-white border border-red-200 text-red-700 flex items-center gap-1 cursor-pointer"
                >
                  <Square className="w-3 h-3" /> Stop
                </button>
              </div>
            </div>
          )}

          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-gradient-to-b from-emerald-50/40 to-gray-50 min-h-[280px]"
          >
            {messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  dir={
                    m.role === 'assistant' &&
                    (LANGUAGES_22.find((l) => l.code === (m.responseLanguage || effectiveLangCode))?.rtl ?? false)
                      ? 'rtl'
                      : 'ltr'
                  }
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-wrap break-words shadow-xs ${
                    m.role === 'user'
                      ? 'bg-[#1B4332] text-white rounded-br-sm'
                      : 'bg-white border border-gray-200 text-gray-800 rounded-bl-sm'
                  }`}
                >
                  <div>{m.content}</div>

                  {m.cards?.marketPrices && m.cards.marketPrices.length > 0 && (
                    <div className="mt-2 space-y-1.5 border-t border-gray-100 pt-2">
                      {m.cards.marketPrices.slice(0, 3).map((mp, i) => (
                        <div key={i} className="bg-emerald-50/70 border border-emerald-100 rounded-lg px-2.5 py-1.5 text-xs flex justify-between">
                          <span className="font-semibold text-emerald-950">{mp.market}, {mp.state}</span>
                          <span className="font-bold text-emerald-700">₹{mp.modalPrice}/{mp.unit}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {m.cards?.bidComparison?.strongestBid && (
                    <div className="mt-2 bg-blue-50 border border-blue-200 rounded-lg p-2 text-xs space-y-1">
                      <p className="font-bold text-blue-900">Strongest Active Bid</p>
                      <p>
                        {m.cards.bidComparison.strongestBid.cropTitle}:{' '}
                        <strong>₹{m.cards.bidComparison.strongestBid.bidAmount}/{m.cards.bidComparison.strongestBid.unit}</strong>{' '}
                        by {m.cards.bidComparison.strongestBid.buyerName}
                      </p>
                      <button
                        type="button"
                        onClick={() => navigate('/farmer/listings')}
                        className="text-blue-700 font-semibold underline flex items-center gap-1 cursor-pointer"
                      >
                        Review in My Listings <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  {m.cards?.listingPreview && (
                    <div className="mt-2 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 text-xs space-y-2">
                      <p className="font-bold text-emerald-900">Listing Preview</p>
                      <div className="grid grid-cols-2 gap-1 text-gray-700">
                        <span>Crop: <strong>{m.cards.listingPreview.crop}</strong></span>
                        <span>Qty: <strong>{m.cards.listingPreview.quantity} {m.cards.listingPreview.unit}</strong></span>
                        <span>Price: <strong>₹{m.cards.listingPreview.expectedPrice}/{m.cards.listingPreview.unit}</strong></span>
                        <span>Grade: <strong>{m.cards.listingPreview.qualityGrade}</strong></span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleSend('Confirm', true)}
                          className="flex-1 bg-emerald-700 text-white font-semibold py-1.5 px-2 rounded-lg hover:bg-emerald-800 cursor-pointer flex items-center justify-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Confirm & Create
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSend('Cancel')}
                          className="px-2.5 py-1.5 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {m.cards?.createdListing && (
                    <div className="mt-2 bg-green-50 border border-green-300 rounded-lg p-2 text-xs">
                      <button
                        type="button"
                        onClick={() => navigate(m.cards!.createdListing!.url)}
                        className="text-green-800 font-bold underline flex items-center gap-1 cursor-pointer"
                      >
                        Open Listing: {m.cards.createdListing.title} <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  {m.role === 'assistant' && (
                    <div className="flex items-center justify-between mt-1.5 pt-1 border-t border-gray-100 text-[10px] text-gray-400">
                      <span className="font-medium uppercase">
                        {m.agentUsed || 'agri_agent'}
                        {m.responseLanguage ? ` • ${m.responseLanguage}` : ''}
                      </span>
                      {(() => {
                        const msgLang = m.responseLanguage || effectiveLangCode;
                        const msgLangMeta = LANGUAGES_22.find((l) => l.code === msgLang) || currentLangMeta;
                        return (
                          <button
                            onClick={() => speakText(m.content, msgLang)}
                            disabled={!msgLangMeta.ttsSupported}
                            className="hover:text-[#1B4332] disabled:opacity-40 cursor-pointer flex items-center gap-1"
                            title={msgLangMeta.ttsSupported ? `Listen (${msgLangMeta.name})` : 'Voice unavailable for this language'}
                          >
                            <Volume2 className="w-3.5 h-3.5" /> {msgLangMeta.ttsSupported ? 'Listen' : 'Text only'}
                          </button>
                        );
                      })()}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-[#1B4332] font-medium bg-white border border-emerald-100 rounded-xl px-3 py-2 w-fit">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce" />
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce [animation-delay:150ms]" />
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce [animation-delay:300ms]" />
                <span>AgriBot is analyzing live data...</span>
              </div>
            )}
          </div>

          <div className="px-3 pt-2 pb-1 bg-white border-t border-gray-100 flex gap-1 overflow-x-auto">
            {(
              [
                { id: 'all', label: effectiveLangCode === 'kn' ? 'ಎಲ್ಲಾ' : 'All' },
                { id: 'market', label: effectiveLangCode === 'kn' ? 'ಮಾರುಕಟ್ಟೆ' : 'Market' },
                { id: 'orders', label: effectiveLangCode === 'kn' ? 'ವಹಿವಾಟು' : 'Orders & Bids' },
                { id: 'help', label: effectiveLangCode === 'kn' ? 'ಸಹಾಯ' : 'Help' },
              ] as Array<{ id: FaqCategory; label: string }>
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFaqCategory(cat.id)}
                className={`text-[11px] px-2 py-0.5 rounded-md font-semibold cursor-pointer transition-colors ${
                  faqCategory === cat.id
                    ? 'bg-[#1B4332] text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="px-3 py-1.5 bg-white flex gap-1.5 overflow-x-auto">
            {suggestedQuestions.map((q) => (
              <button
                key={q}
                onClick={() => handleSend(q)}
                className="text-xs px-2.5 py-1 rounded-full bg-[#D8F3DC] text-[#1B4332] font-semibold whitespace-nowrap hover:bg-[#B7E4C7] cursor-pointer transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          {apiError && (
            <div className="px-3 py-1.5 bg-red-50 border-t border-red-100 text-[11px] text-red-700 flex items-center justify-between gap-2">
              <span>{apiError}</span>
              {lastFailedText && (
                <button
                  type="button"
                  onClick={() => handleSend(lastFailedText)}
                  className="font-bold underline cursor-pointer shrink-0 flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> Retry
                </button>
              )}
            </div>
          )}

          {speechError && (
            <div className="px-3 py-1.5 bg-red-50 border-t border-red-100 text-[11px] text-red-700 flex items-center justify-between gap-2">
              <span>{speechError}</span>
              <button type="button" onClick={toggleVoiceInput} className="font-bold underline cursor-pointer shrink-0">
                Retry
              </button>
            </div>
          )}

          {recognizedReady && (
            <div className="px-3 py-1 bg-emerald-50 border-t border-emerald-100 text-[11px] text-emerald-800">
              Voice transcript ready — edit if needed and press Send.
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-2.5 border-t border-gray-200 bg-white flex items-center gap-2"
          >
            <button
              type="button"
              onClick={toggleVoiceInput}
              className={`p-2 rounded-xl cursor-pointer transition-colors ${
                listening ? 'bg-red-100 text-red-600 animate-pulse' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
              title={`Voice Input (${currentLangMeta.name})`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                currentLangMeta.sampleGreeting
                  ? `${currentLangMeta.nativeName}...`
                  : 'Ask AgriBot...'
              }
              className="flex-1 text-sm px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#40916C]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2.5 rounded-xl bg-[#1B4332] text-white hover:bg-[#2D6A4F] disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
