export interface PublicUser {
  id: string;
  fullName: string;
  email: string;
  createdAt: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: PublicUser;
    }
  }
}

export {};
