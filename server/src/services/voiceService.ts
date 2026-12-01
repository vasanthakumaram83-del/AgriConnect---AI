import { env } from '../config/env';
import { SUPPORTED_22_LANGUAGES } from '../utils/constants';
import { BadRequestError } from '../utils/errors';

export function isBhashiniConfigured(): boolean {
  return Boolean(env.bhashiniApiKey && env.bhashiniUserId);
}

export function getLanguageMeta(code: string) {
  return SUPPORTED_22_LANGUAGES.find((l) => l.code === code) || SUPPORTED_22_LANGUAGES[0];
}

export function getVoiceCapabilities(languageCode?: string) {
  const bhashini = isBhashiniConfigured();
  const list = SUPPORTED_22_LANGUAGES.map((lang) => {
    const sttSupported = bhashini ? true : lang.sttSupported;
    const ttsSupported = bhashini ? true : lang.ttsSupported;
    return {
      ...lang,
      sttSupported,
      ttsSupported,
      sttProvider: bhashini ? 'bhashini' : lang.sttSupported ? 'web_speech_api' : 'text_fallback',
      ttsProvider: bhashini ? 'bhashini' : lang.ttsSupported ? 'web_speech_api' : 'text_only',
    };
  });

  if (languageCode) {
    const match = list.find((l) => l.code === languageCode);
    return {
      bhashiniConfigured: bhashini,
      language: match || list[0],
    };
  }

  return {
    bhashiniConfigured: bhashini,
    languages: list,
  };
}

export async function transcribeAudio(params: {
  audioBuffer: Buffer;
  mimeType: string;
  language: string;
}): Promise<{ transcript: string; provider: 'bhashini'; language: string }> {
  const lang = getLanguageMeta(params.language);

  if (!isBhashiniConfigured()) {
    throw new BadRequestError(
      `Server-side ASR (Bhashini) is not configured. Use browser Web Speech API (${lang.bcp47}) or text input.`,
      'VOICE_PROVIDER_NOT_CONFIGURED'
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const audioBase64 = params.audioBuffer.toString('base64');
    const response = await fetch('https://dhruva-api.bhashini.gov.in/services/inference/pipeline', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: env.bhashiniApiKey,
        userID: env.bhashiniUserId,
      },
      body: JSON.stringify({
        pipelineTasks: [
          {
            taskType: 'asr',
            config: {
              language: { sourceLanguage: lang.code },
              audioFormat: params.mimeType.includes('wav') ? 'wav' : 'webm',
              samplingRate: 16000,
            },
          },
        ],
        inputData: {
          audio: [{ audioContent: audioBase64 }],
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new BadRequestError('Bhashini speech recognition failed. Please retry or type your question.', 'ASR_FAILED');
    }

    const data = (await response.json()) as {
      pipelineResponse?: Array<{ output?: Array<{ source?: string }> }>;
    };
    const transcript = data.pipelineResponse?.[0]?.output?.[0]?.source?.trim() || '';
    if (!transcript) {
      throw new BadRequestError('Could not recognize speech clearly. Please try again.', 'ASR_EMPTY');
    }

    return { transcript, provider: 'bhashini', language: lang.code };
  } catch (err) {
    if (err instanceof BadRequestError) throw err;
    throw new BadRequestError('Speech recognition timed out or failed. Please try again.', 'ASR_ERROR');
  } finally {
    clearTimeout(timeout);
  }
}

export async function synthesizeSpeech(params: {
  text: string;
  language: string;
}): Promise<{
  provider: 'bhashini' | 'web_speech_api' | 'text_only';
  supported: boolean;
  bcp47: string;
  audioBase64?: string;
  mimeType?: string;
  notice?: string;
}> {
  const lang = getLanguageMeta(params.language);

  if (!isBhashiniConfigured()) {
    return {
      provider: lang.ttsSupported ? 'web_speech_api' : 'text_only',
      supported: lang.ttsSupported,
      bcp47: lang.bcp47,
      notice: lang.ttsSupported
        ? undefined
        : `Voice output is not available for ${lang.name} (${lang.nativeName}) without Bhashini TTS. Showing text response.`,
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch('https://dhruva-api.bhashini.gov.in/services/inference/pipeline', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: env.bhashiniApiKey,
        userID: env.bhashiniUserId,
      },
      body: JSON.stringify({
        pipelineTasks: [
          {
            taskType: 'tts',
            config: {
              language: { sourceLanguage: lang.code },
              gender: 'female',
            },
          },
        ],
        inputData: {
          input: [{ source: params.text.slice(0, 1000) }],
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return {
        provider: lang.ttsSupported ? 'web_speech_api' : 'text_only',
        supported: lang.ttsSupported,
        bcp47: lang.bcp47,
      };
    }

    const data = (await response.json()) as {
      pipelineResponse?: Array<{ audio?: Array<{ audioContent?: string }> }>;
    };
    const audioBase64 = data.pipelineResponse?.[0]?.audio?.[0]?.audioContent;
    if (!audioBase64) {
      return {
        provider: lang.ttsSupported ? 'web_speech_api' : 'text_only',
        supported: lang.ttsSupported,
        bcp47: lang.bcp47,
      };
    }

    return {
      provider: 'bhashini',
      supported: true,
      bcp47: lang.bcp47,
      audioBase64,
      mimeType: 'audio/wav',
    };
  } catch {
    return {
      provider: lang.ttsSupported ? 'web_speech_api' : 'text_only',
      supported: lang.ttsSupported,
      bcp47: lang.bcp47,
    };
  } finally {
    clearTimeout(timeout);
  }
}
