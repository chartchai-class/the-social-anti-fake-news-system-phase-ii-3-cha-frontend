export type Role = "READER" | "MEMBER" | "ADMIN";

export interface User {
  id: number;
  firstname: string;
  lastname: string;
  email: string;
  profileImageUrl: string | null;
  roles: Role[];
}

export interface UserDTO {
  id: number;
  firstname: string; 
  lastname: string; 
  profileImageUrl: string | null;
  roles: Role[];
}

export interface AuthState {
  token: string | null;
  user: User | null;
}
// --- News & Comment Types ---

export interface CommentDTO {
  id: number;
  voter: UserDTO; 
  choice: "FAKE" | "NOT_FAKE";
  comment: string | null;
  imageUrl: string | null;
  createdAt: string;
  newsId: number;
}

export interface New {
  id: number;
  topic: string;
  shortDetail: string;
  fullDetail: string;
  reporter: UserDTO; 
  status: "FAKE" | "NOT_FAKE" | "UNDECIDED"; 
  imageNews: string; 
  createdAt: string; 
  votesFake: number;
  votesNotFake: number;
  
  comments: CommentDTO[];
}
export interface MessageState {
  messages: string
}
