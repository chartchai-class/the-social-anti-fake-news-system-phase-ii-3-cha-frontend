export interface New {
  id: number;
  topic: string;
  shortDetail: string;
  fullDetail: string;
  reporter: string; // Stays as string for mock API
  status: string;
  date: string;
  time: string;
  imageLink: string;
  votesFake: number;
  votesNotFake: number;
  comments: Comment[];
}

export interface Comment {
  id: number;
  user: string;
  vote: string;
  comment: string;
  imageUrl: string;
  createdAt: string;
}

export interface User {
  id: number
  name: string
  email: string
  roles: string[]
}


export interface MessageState {
  messages: string
}

// NOTE: This Event/EventState is from your old lab,
// but the 'Event' type itself is not defined.
export interface EventState {
  event: Event | null
}

// --- ADDED FOR MANAGE MEMBER MOCKUP ---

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

