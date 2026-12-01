import { useLanguage } from '../../contexts/LanguageContext';
import { LANGUAGES_22 } from '../../config/constants';
import { Card, Badge, PageBanner } from '../../components/ui/UI';
import { Check, Mic } from 'lucide-react';
import toast from 'react-hot-toast';

export function LanguageSelect() {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <PageBanner
        theme="green"
        badge="MULTILINGUAL ACCESSIBILITY"
        title="22 Scheduled Indian Languages"
        subtitle="Select your preferred language. Speech-to-Text & Text-to-Speech are active via Web Speech API for supported locales, with Bhashini API abstraction ready for full coverage."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {LANGUAGES_22.map((lang) => {
          const active = language === lang.code;
          return (
            <button
              key={lang.code}
              onClick={() => {
                setLanguage(lang.code);
                toast.success(`Language switched to ${lang.name} (${lang.nativeName})`);
              }}
              className="text-left cursor-pointer"
            >
              <Card className={`transition-all ${active ? 'border-2 border-green-600 bg-green-50/50 shadow-md' : 'hover:border-green-300'}`}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-lg font-bold text-gray-900">{lang.nativeName}</p>
                    <p className="text-sm text-gray-500">{lang.name}</p>
                  </div>
                  {active && (
                    <span className="p-1.5 rounded-full bg-green-700 text-white">
                      <Check className="w-4 h-4" />
                    </span>
                  )}
                </div>
                <div className="mt-3 flex items-center gap-2">
                  {lang.sttSupported ? (
                    <Badge color="green">
                      <Mic className="w-3 h-3 mr-1" /> Voice Ready
                    </Badge>
                  ) : (
                    <Badge color="gray">Bhashini Provider Ready</Badge>
                  )}
                </div>
              </Card>
            </button>
          );
        })}
      </div>
    </div>
  );
}
