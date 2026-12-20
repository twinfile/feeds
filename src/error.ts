export class FeedError extends Error {
  readonly provider: string;

  constructor(message: string, provider: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'FeedError';
    this.provider = provider;
  }
}
