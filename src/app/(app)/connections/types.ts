export type ConnectionRow = {
  id: string;
  requester_id: string;
  recipient_id: string;
  recipient_username: string;
  status: "pending" | "accepted" | "declined";
  created_at: string;
};

export type ConnectionPerson = {
  id: string;
  username: string | null;
  display_name: string;
  avatar_url: string | null;
};
