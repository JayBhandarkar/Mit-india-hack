export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar_url?: string | null;
  joined_at?: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: UserProfile;
  message: string;
}
