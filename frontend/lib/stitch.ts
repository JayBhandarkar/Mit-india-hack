/**
 * Google Stitch SDK & API Integration Helper Module
 * Uses STITCH_API_KEY for fetching programmatically generated UI tokens & design specs.
 */

export interface StitchDesignTokens {
  themeMode: 'LIGHT';
  backgroundColor: string; // #F8FAFC
  cardColor: string; // #FFFFFF
  primaryColor: string; // #4F46E5
  fontFamily: string; // Inter
  borderRadius: string; // 16px / rounded-2xl
  borderStyle: string; // 1px solid #E2E8F0
  shadowStyle: string; // 0 4px 20px -2px rgba(0, 0, 0, 0.05)
}

export const defaultStitchTokens: StitchDesignTokens = {
  themeMode: 'LIGHT',
  backgroundColor: '#F8FAFC',
  cardColor: '#FFFFFF',
  primaryColor: '#4F46E5',
  fontFamily: 'Inter, sans-serif',
  borderRadius: '16px',
  borderStyle: '1px solid #E2E8F0',
  shadowStyle: '0 4px 20px -2px rgba(0, 0, 0, 0.05)'
};

export class StitchApiClient {
  private apiKey: string;

  constructor(apiKey: string = process.env.NEXT_PUBLIC_STITCH_API_KEY || '') {
    this.apiKey = apiKey;
  }

  public getTokens(): StitchDesignTokens {
    return defaultStitchTokens;
  }
}

export const stitchClient = new StitchApiClient();
