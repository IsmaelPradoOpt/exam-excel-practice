import Cerebras from '@cerebras/cerebras_cloud_sdk';

// create a singleton Cerebras client; the key must be provided via Vite env variable
const cerebras = new Cerebras({
  apiKey: import.meta.env.VITE_CEREBRAS_API_KEY || ''
});

export interface ChatCompletionParams {
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
  model?: string;
  max_completion_tokens?: number;
  temperature?: number;
  top_p?: number;
  reasoning_effort?: 'none' | 'low' | 'medium' | 'high';
  stream?: boolean;
}

export const ai = {
  async createChatCompletion(params: ChatCompletionParams) {
    return cerebras.chat.completions.create({
      model: params.model || 'gpt-oss-120b',
      messages: params.messages,
      max_completion_tokens: params.max_completion_tokens,
      temperature: params.temperature,
      top_p: params.top_p,
      reasoning_effort: params.reasoning_effort === 'none' ? null : params.reasoning_effort,
      stream: params.stream,
    } as any);
  },

  async *streamChatCompletion(params: ChatCompletionParams) {
    const stream = (await cerebras.chat.completions.create({
      model: params.model || 'gpt-oss-120b',
      messages: params.messages,
      max_completion_tokens: params.max_completion_tokens,
      temperature: params.temperature,
      top_p: params.top_p,
      reasoning_effort: params.reasoning_effort === 'none' ? null : params.reasoning_effort,
      stream: true,
    } as any)) as any;

    for await (const chunk of stream) {
      const content = chunk?.choices?.[0]?.delta?.content || '';
      if (content) {
        yield content;
      }
    }
  },
};
