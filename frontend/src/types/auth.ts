export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  createdAt: string;
}

export interface AuthResponseData {
  token: string;
  user: AuthUser;
}
