export interface New {
  id: number
  topic: string
  shortDetail: string
  fullDetail: string
  imageNews: string
  status: "FAKE" | "NOT_FAKE" | "UNDECIDED"
  reporter: User
  createdAt: string
  votesFake: number
  votesNotFake: number
  comments: Comment[]
}

export interface Comment {
  id: number
  voterName: string
  vote: "FAKE" | "NOT_FAKE"
  comment: string
  imageUrl: string
  createdAt: string
  newsId: number
}

// Defines the user roles
export type Role = "READER" | "MEMBER" | "ADMIN";

// Defines the User object for the UI
export interface User {
  id: number;
  firstname: string;
  lastname: string;
  email: string;
  profileImageUrl: string | null;
  roles: Role[];
}

